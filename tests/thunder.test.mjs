import test from 'node:test';
import assert from 'node:assert/strict';
import { thunder } from '../src/audio/ambience/thunder.js';
import { rng } from '../src/audio/rng.js';

function withAudioMocks(run) {
  const prev = {
    GainNode: globalThis.GainNode,
    BiquadFilterNode: globalThis.BiquadFilterNode,
    StereoPannerNode: globalThis.StereoPannerNode,
    ConstantSourceNode: globalThis.ConstantSourceNode
  };

  const filters = [];
  const clocks = [];
  const targets = [];

  class MockNode {
    constructor(context) { this.context = context; }
    connect(dest) { return dest; }
    disconnect() {}
  }

  class MockParam {
    constructor(value = 0) { this.value = value; }
    setTargetAtTime(value, time, tau) {
      targets.push({ value, time, tau });
    }
  }

  class MockGainNode extends MockNode {
    constructor(c, opts = {}) {
      super(c);
      this.gain = new MockParam(opts.gain ?? 1);
    }
  }

  class MockBiquadFilterNode extends MockNode {
    constructor(c, opts = {}) {
      super(c);
      this.type = opts.type ?? 'lowpass';
      this.frequency = new MockParam(opts.frequency ?? 350);
      this.Q = new MockParam(opts.Q ?? 1);
      this.gain = new MockParam(opts.gain ?? 0);
      filters.push({ type: this.type, frequency: opts.frequency, Q: opts.Q });
    }
  }

  class MockStereoPannerNode extends MockNode {
    constructor(c, opts = {}) {
      super(c);
      this.pan = new MockParam(opts.pan ?? 0);
    }
  }

  class MockConstantSourceNode extends MockNode {
    constructor(c, opts = {}) {
      super(c);
      this.offset = new MockParam(opts.offset ?? 1);
      this.startedAt = null;
      this.stoppedAt = null;
      clocks.push(this);
    }
    start(t = 0) { this.startedAt = t; }
    stop(t = 0) { this.stoppedAt = t; }
  }

  Object.assign(globalThis, {
    GainNode: MockGainNode,
    BiquadFilterNode: MockBiquadFilterNode,
    StereoPannerNode: MockStereoPannerNode,
    ConstantSourceNode: MockConstantSourceNode
  });

  const ctx = { currentTime: 0 };
  const noise = {
    brown: new MockNode(ctx),
    pink: new MockNode(ctx),
    white: new MockNode(ctx)
  };
  const dest = new MockNode(ctx);

  try {
    return run({ ctx, noise, dest, filters, clocks, targets });
  } finally {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
    }
  }
}

test('onThunder emits valid metadata and delays rumble/crack scheduling by distance', () => {
  withAudioMocks(({ ctx, noise, dest, clocks, targets }) => {
    const records = [];
    let clockOffset = 0;
    let targetOffset = 0;

    const layer = thunder(ctx, noise, dest, rng(42), ev => {
      records.push({
        ev,
        clocks: clocks.slice(clockOffset),
        targets: targets.slice(targetOffset)
      });
      clockOffset = clocks.length;
      targetOffset = targets.length;
    });
    layer.schedule(0, 600, { frequency: 'frequent' });

    assert.ok(records.length >= 6, 'produces multiple storm events');
    let checkedNear = false;
    for (const { ev, clocks: evClocks, targets: evTargets } of records) {
      const expectedDelay = Math.min(2.5, ev.dist * 2.5);
      assert.equal(ev.delay, expectedDelay);
      assert.ok(Math.abs(ev.soundAt - (ev.t0 + ev.delay)) < 1e-9);
      assert.ok(ev.dist >= 0 && ev.dist < 1);
      assert.ok(ev.side >= -0.7 && ev.side <= 0.7);
      assert.ok(ev.peak > 0);

      for (const c of evClocks) {
        assert.ok(Math.abs(c.startedAt - ev.soundAt) < 1e-9, 'all noise tap clocks start at soundAt rather than t0');
      }
      assert.ok(
        evTargets.some(t => Math.abs(t.time - ev.soundAt) < 1e-9),
        'rumble envelope starts at soundAt'
      );

      if (ev.dist < 0.45 && ev.delay > 0.05) {
        checkedNear = true;
        assert.equal(evClocks.length, 3, 'near strike creates 2 rumble taps plus 1 crack tap');
        assert.ok(
          evTargets.some(t => Math.abs(t.time - (ev.soundAt + 0.01)) < 1e-9),
          'near crack attack is scheduled at soundAt + 0.01'
        );
        assert.ok(
          evTargets.some(t => Math.abs(t.time - (ev.soundAt + 0.03)) < 1e-9),
          'near crack decay is scheduled at soundAt + 0.03'
        );
      }
    }
    assert.equal(checkedNear, true, 'verified at least one delayed near strike with crack');
  });
});

test('throwing onThunder callback does not abort scheduling or duplicate same-t0 storms', () => {
  withAudioMocks(({ ctx, noise, dest, clocks }) => {
    let calls = 0;
    const layer = thunder(ctx, noise, dest, rng(42), () => {
      calls++;
      throw new Error('observer failure');
    });

    assert.doesNotThrow(() => layer.schedule(0, 20, { frequency: 'occasional' }));
    const afterFirst = clocks.length;
    assert.ok(calls >= 1 && afterFirst > 0, 'first storm scheduled despite throwing callback');

    assert.doesNotThrow(() => layer.schedule(0, 20, { frequency: 'occasional' }));
    assert.equal(clocks.length, afterFirst, 'subsequent schedule over same window does not duplicate t0 storm');
  });
});

test('thunder metadata and scheduling times are deterministic per seed and diverge across seeds', () => {
  const capture = seed => withAudioMocks(({ ctx, noise, dest, clocks, targets }) => {
    const events = [];
    const layer = thunder(ctx, noise, dest, rng(seed), ev => events.push(ev));
    layer.schedule(0, 150, { frequency: 'frequent' });
    return {
      events,
      clockStarts: clocks.map(c => c.startedAt),
      targetTimes: targets.map(t => t.time)
    };
  });

  const a = capture(1337);
  const b = capture(1337);
  const c = capture(7331);

  assert.deepEqual(a, b);
  assert.notDeepEqual(a.events, c.events);
});

test('thunder works with default no-op when onThunder callback is omitted', () => {
  withAudioMocks(({ ctx, noise, dest, clocks }) => {
    const layer = thunder(ctx, noise, dest, rng(7));
    assert.doesNotThrow(() => layer.schedule(0, 80, { frequency: 'frequent' }));
    assert.ok(clocks.length > 0);
  });
});

test('crack bandpass filter is created only for near strikes (dist < 0.45)', () => {
  withAudioMocks(({ ctx, noise, dest, filters }) => {
    let nearCount = 0;
    let farCount = 0;
    let prevFilterLen = 0;

    const layer = thunder(ctx, noise, dest, rng(2026), ev => {
      const added = filters.slice(prevFilterLen);
      prevFilterLen = filters.length;
      const bandpassCount = added.filter(f => f.type === 'bandpass').length;
      if (ev.dist < 0.45) {
        nearCount++;
        assert.equal(bandpassCount, 1, 'near strike creates exactly one bandpass crack filter');
      } else {
        farCount++;
        assert.equal(bandpassCount, 0, 'far strike creates no bandpass crack filter');
      }
    });

    layer.schedule(0, 600, { frequency: 'frequent' });
    assert.ok(nearCount > 0 && farCount > 0, 'test covers both near and far strikes');
  });
});
