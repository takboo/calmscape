import test from 'node:test';
import assert from 'node:assert/strict';
import { atmosphere, inkFor, inkRgbFor, baseFor } from '../src/ui/atmosphere.js';
import { sceneIds } from '../src/state.js';

function createHarness({ reduceMatches = false, shaderCompileOk = true } = {}) {
  const winListeners = new Map();
  const docListeners = new Map();
  const reduceListeners = [];
  const rafQueue = [];
  let rafId = 0;

  const makeEvents = () => {
    const map = new Map();
    return {
      addEventListener(type, fn) {
        if (!map.has(type)) map.set(type, []);
        map.get(type).push(fn);
      },
      dispatch(type, ev = {}) {
        for (const fn of map.get(type) ?? []) fn(ev);
      }
    };
  };

  const make2D = () => {
    const ops = [];
    return {
      ops,
      setTransform() {},
      clearRect(...args) { ops.push(['clearRect', ...args]); },
      fillRect(...args) { ops.push(['fillRect', ...args]); },
      createRadialGradient(...args) { ops.push(['radialGradient', ...args]); return { addColorStop() {} }; },
      createLinearGradient(...args) { ops.push(['linearGradient', ...args]); return { addColorStop() {} }; },
      beginPath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, bezierCurveTo() {},
      arc() {}, ellipse() {}, closePath() {}, stroke() {}, fill() {},
      set fillStyle(v) { ops.push(['fillStyle', v]); },
      set strokeStyle(v) {},
      set lineWidth(v) {},
      set lineCap(v) {}
    };
  };

  const makeGL = () => {
    const ops = [];
    return {
      ops,
      VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4,
      ARRAY_BUFFER: 5, STATIC_DRAW: 6, FLOAT: 7, TRIANGLES: 8,
      createShader() { return {}; },
      shaderSource() {},
      compileShader() {},
      getShaderParameter() { return shaderCompileOk; },
      deleteShader() {},
      createProgram() { return {}; },
      attachShader() {},
      linkProgram() {},
      getProgramParameter() { return shaderCompileOk; },
      deleteProgram() {},
      createBuffer() { return {}; },
      bindBuffer() {},
      bufferData() {},
      getAttribLocation() { return 0; },
      enableVertexAttribArray() {},
      vertexAttribPointer() {},
      useProgram() {},
      getUniformLocation(_, name) { return name; },
      viewport(...args) { ops.push(['viewport', ...args]); },
      uniform1f(u, v) { ops.push(['uniform1f', u, v]); },
      uniform2f() {},
      uniform3f() {},
      drawArrays(...args) { ops.push(['drawArrays', ...args]); }
    };
  };

  const makeCanvas = (glFactory) => {
    const ev = makeEvents();
    let locked = null, gl = null, ctx2d = null;
    return {
      width: 0, height: 0,
      addEventListener: ev.addEventListener,
      dispatch: ev.dispatch,
      get gl() { return gl; },
      get ctx2d() { return ctx2d; },
      getContext(kind) {
        if (locked && locked !== kind) return null;
        locked = kind;
        if (kind === 'webgl') { gl ??= glFactory ? glFactory() : null; return gl; }
        if (kind === '2d') { ctx2d ??= make2D(); return ctx2d; }
        return null;
      }
    };
  };

  const reduce = {
    matches: reduceMatches,
    addEventListener(type, fn) { if (type === 'change') reduceListeners.push(fn); },
    set(next) {
      reduce.matches = next;
      for (const fn of reduceListeners) fn({ matches: next });
    }
  };

  const doc = {
    hidden: false,
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    },
    dispatch(type, ev = {}) {
      for (const fn of docListeners.get(type) ?? []) fn(ev);
    }
  };

  const prev = {
    innerWidth: globalThis.innerWidth,
    innerHeight: globalThis.innerHeight,
    devicePixelRatio: globalThis.devicePixelRatio,
    matchMedia: globalThis.matchMedia,
    requestAnimationFrame: globalThis.requestAnimationFrame,
    addEventListener: globalThis.addEventListener,
    document: globalThis.document,
    setTimeout: globalThis.setTimeout
  };

  const timers = [];
  Object.assign(globalThis, {
    innerWidth: 1200,
    innerHeight: 800,
    devicePixelRatio: 1,
    matchMedia: () => reduce,
    requestAnimationFrame: (fn) => { rafQueue.push(fn); return ++rafId; },
    addEventListener: (type, fn) => {
      if (!winListeners.has(type)) winListeners.set(type, []);
      winListeners.get(type).push(fn);
    },
    document: doc,
    setTimeout: (fn) => { timers.push(fn); return timers.length; }
  });

  const stepFrame = (now) => {
    const fn = rafQueue.shift();
    if (fn) fn(now);
  };
  const flushTimer = () => {
    const fn = timers.shift();
    if (fn) fn();
  };
  const restore = () => {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
    }
  };

  return {
    sky: makeCanvas(makeGL),
    fx: makeCanvas(null),
    reduce,
    doc,
    rafQueue,
    timers,
    stepFrame,
    flushTimer,
    restore
  };
}

test('palette helpers return valid hex, rgb tuple, and fallback for unknown scenes', () => {
  for (const id of sceneIds) {
    assert.match(inkFor(id), /^#[0-9a-f]{6}$/i);
    assert.match(baseFor(id), /^#[0-9a-f]{6}$/i);
    assert.match(inkRgbFor(id), /^\d+, \d+, \d+$/);
  }
  assert.equal(inkFor('unknown-scene'), inkFor('rain-desk'));
  assert.equal(baseFor('unknown-scene'), baseFor('rain-desk'));
});

test('2D sky fallback renders on separate #fx canvas after WebGL shader compile failure', () => {
  const h = createHarness({ shaderCompileOk: false });
  try {
    atmosphere(h.sky, () => ({ id: 'rain-desk', layers: {}, playing: false }), { fxCanvas: h.fx });
    assert.equal(h.sky.ctx2d, null, '#sky remains locked to WebGL per HTML canvas spec');
    h.stepFrame(16);
    const fxFills = h.fx.ctx2d.ops.filter(([op]) => op === 'fillRect');
    const fxClears = h.fx.ctx2d.ops.filter(([op]) => op === 'clearRect');
    assert.ok(fxFills.length >= 4, 'fallback draws opaque base + color fields on #fx');
    assert.equal(fxClears.length, 0, 'drawFX does not clear the 2D sky fallback');
  } finally {
    h.restore();
  }
});

test('two-argument atmosphere(canvas, read) renders 2D sky directly without locking canvas to WebGL', () => {
  const h = createHarness({ shaderCompileOk: false });
  try {
    atmosphere(h.sky, () => ({ id: 'rain-desk', layers: {}, playing: false }));
    assert.equal(h.sky.gl, null, '2-arg mode never acquires WebGL on #sky');
    assert.ok(h.sky.ctx2d, '2-arg mode acquires 2D context on #sky');
    h.stepFrame(16);
    const skyFills = h.sky.ctx2d.ops.filter(([op]) => op === 'fillRect');
    assert.ok(skyFills.length >= 4, '2-arg mode draws base + color fields directly on #sky');
  } finally {
    h.restore();
  }
});

test('shader u_time stays within [0, 2*PI) and all shader time harmonics are exact integers for seamless wrap', () => {
  const h = createHarness({ shaderCompileOk: true });
  try {
    let fragSrc = '';
    const origGetContext = h.sky.getContext.bind(h.sky);
    h.sky.getContext = (kind) => {
      const ctx = origGetContext(kind);
      if (kind === 'webgl' && ctx) {
        const origSource = ctx.shaderSource.bind(ctx);
        ctx.shaderSource = (sh, src) => { if (src.includes('u_time')) fragSrc = src; origSource(sh, src); };
      }
      return ctx;
    };
    atmosphere(h.sky, () => ({ id: 'rain-desk', layers: {}, playing: true }), { fxCanvas: h.fx });
    h.stepFrame(16);
    const uTimeOp = h.sky.gl.ops.filter(([op, u]) => op === 'uniform1f' && u === 'u_time').at(-1);
    assert.ok(uTimeOp[2] >= 0 && uTimeOp[2] < Math.PI * 2, 'u_time stays within [0, 2*PI)');
    assert.ok(fragSrc.includes('float t = u_time;'));
    const mults = [...fragSrc.matchAll(/\bt\s*\*\s*(\d+(?:\.\d+)?)/g)].map(m => Number(m[1]));
    assert.ok(mults.length >= 10, 'shader contains harmonic time multipliers');
    for (const k of mults) assert.ok(Number.isInteger(k), `time harmonic ${k} must be an integer for seamless 2*PI wrap`);
  } finally {
    h.restore();
  }
});

test('context loss falls back to #fx 2D sky and context restoration redraws under reduced motion', () => {
  const h = createHarness({ reduceMatches: true, shaderCompileOk: true });
  try {
    atmosphere(h.sky, () => ({ id: 'fire-cabin', layers: {}, playing: false }), { fxCanvas: h.fx });
    h.stepFrame(16);
    assert.equal(h.sky.gl.ops.filter(([op]) => op === 'drawArrays').length, 1);

    let prevented = false;
    h.fx.ctx2d.ops.length = 0;
    h.sky.dispatch('webglcontextlost', { preventDefault() { prevented = true; } });
    assert.equal(prevented, true);
    assert.equal(h.rafQueue.length, 1, 'context loss schedules one-shot fallback frame under reduced motion');
    h.stepFrame(32);
    assert.ok(h.fx.ctx2d.ops.some(([op]) => op === 'fillRect'), 'lost WebGL draws 2D sky onto #fx');

    h.sky.gl.ops.length = 0;
    h.sky.dispatch('webglcontextrestored');
    assert.equal(h.rafQueue.length, 1, 'context restoration queues one-shot redraw under reduced motion');
    h.stepFrame(48);
    assert.equal(h.sky.gl.ops.filter(([op]) => op === 'drawArrays').length, 1, 'restored WebGL draws immediately');
  } finally {
    h.restore();
  }
});

test('enabling reduced motion during playback clears audio energy and publishes zero --energy', () => {
  const h = createHarness({ reduceMatches: false, shaderCompileOk: true });
  try {
    const published = [];
    const energyTarget = { style: { setProperty(k, v) { if (k === '--energy') published.push(v); } } };
    const analyser = {
      frequencyBinCount: 64,
      getByteFrequencyData(arr) { arr.fill(220); }
    };
    let playing = true;
    atmosphere(h.sky, () => ({ id: 'rain-desk', layers: {}, playing }), {
      fxCanvas: h.fx,
      getAnalyser: () => analyser,
      energyTarget
    });

    h.stepFrame(100);
    h.flushTimer();
    h.stepFrame(200);
    assert.ok(published.length > 0 && Number(published.at(-1)) > 0.2, 'energy rises during playback');

    h.reduce.set(true);
    h.stepFrame(230);
    assert.equal(published.at(-1), '0.000', 'reduced motion immediately resets --energy to 0');
    const lastUniform = h.sky.gl.ops.filter(([op, u]) => op === 'uniform1f' && u === 'u_energy').at(-1);
    assert.equal(lastUniform[2], 0, 'shader u_energy is zero under reduced motion');
  } finally {
    h.restore();
  }
});

function captureGradients(ctx2d) {
  const stops = [];
  const wrap = (orig) => function (...args) {
    orig.apply(this, args);
    return {
      addColorStop(offset, color) { stops.push({ offset, color }); }
    };
  };
  ctx2d.createRadialGradient = wrap(ctx2d.createRadialGradient);
  ctx2d.createLinearGradient = wrap(ctx2d.createLinearGradient);
  return stops;
}

function maxAlphaMatching(stops, rgbPrefix) {
  let peak = 0;
  for (const s of stops) {
    if (!s.color.startsWith(rgbPrefix)) continue;
    const m = s.color.match(/rgba\(\d+,\d+,\d+,([0-9.]+)\)/);
    if (m) peak = Math.max(peak, Number(m[1]));
  }
  return peak;
}

test('thunder layer enabled without refresh.thunder never produces spontaneous lightning flashes', () => {
  const h = createHarness({ reduceMatches: false, shaderCompileOk: true });
  try {
    atmosphere(
      h.sky,
      () => ({ id: 'rain-desk', layers: { thunder: { on: true, volume: 0.9, frequency: 'frequent' } }, playing: true }),
      { fxCanvas: h.fx }
    );
    const stops = captureGradients(h.fx.ctx2d);

    let now = 0;
    for (let i = 0; i < 60; i++) {
      stops.length = 0;
      now += 100;
      h.stepFrame(now);
      h.flushTimer();
      // Cool cloud-flash tint mixes ink (#a9c1d9 -> 169,193,217) with [226,238,252] -> (200,218,236)
      assert.equal(maxAlphaMatching(stops, 'rgba(200,218,236,'), 0, 'no spontaneous cloud flash without event');
      // Cast lightning wall shadow tint mixes ink with [225,236,252] -> (203,219,238)
      assert.equal(maxAlphaMatching(stops, 'rgba(203,219,238,'), 0, 'no spontaneous wall projection without event');
    }
  } finally {
    h.restore();
  }
});

test('refresh.thunder distinguishes near vs far strikes and stays static/capped under reduced motion', () => {
  const sampleSeries = (ev, reduceMatches = false) => {
    const h = createHarness({ reduceMatches, shaderCompileOk: true });
    try {
      const refresh = atmosphere(
        h.sky,
        () => ({ id: 'rain-desk', layers: { thunder: { on: true, volume: 0.8 } }, playing: false }),
        { fxCanvas: h.fx }
      );
      const stops = captureGradients(h.fx.ctx2d);
      h.stepFrame(100);
      assert.equal(h.rafQueue.length, 0);
      assert.equal(h.timers.length, 0);

      refresh.thunder(ev);
      const cloudSeries = [];
      const castSeries = [];
      let now = 100;
      for (let i = 0; i < 20; i++) {
        if (!h.rafQueue.length && h.timers.length) h.flushTimer();
        if (!h.rafQueue.length) break;
        stops.length = 0;
        now += 60;
        h.stepFrame(now);
        cloudSeries.push(maxAlphaMatching(stops, 'rgba(200,218,236,'));
        castSeries.push(maxAlphaMatching(stops, 'rgba(203,219,238,'));
      }
      return { cloudSeries, castSeries, pendingTimers: h.timers.length, pendingRaf: h.rafQueue.length };
    } finally {
      h.restore();
    }
  };

  const near = sampleSeries({ dist: 0.2, side: -0.5, peak: 0.9 }, false);
  const far = sampleSeries({ dist: 0.8, side: 0.6, peak: 0.7 }, false);
  const reduced = sampleSeries({ dist: 0.15, side: -0.4, peak: 0.95 }, true);

  assert.ok(near.cloudSeries[0] > far.cloudSeries[0], 'near strike opens brighter than far strike');
  assert.ok(Math.max(...near.cloudSeries) <= 0.14, 'cloud flash alpha stays capped <= 0.14');
  assert.ok(Math.max(...near.castSeries) <= 0.14, 'wall shadow cast alpha stays capped <= 0.14');

  const hasEchoRebound = near.cloudSeries.some((v, i) => i > 1 && v > near.cloudSeries[i - 1] + 0.005);
  assert.equal(hasEchoRebound, true, 'near strike (dist < 0.45) produces a secondary echo rebound');

  const farHasRebound = far.cloudSeries.some((v, i) => i > 0 && v > far.cloudSeries[i - 1] + 0.001);
  assert.equal(farHasRebound, false, 'far strike (dist >= 0.45) decays monotonically without echo');

  assert.equal(reduced.cloudSeries.length, 1, 'reduced motion renders a single static frame with no flash loop');
  assert.ok(reduced.cloudSeries[0] > 0 && reduced.cloudSeries[0] <= 0.06, 'reduced motion thunder shimmer <= 0.06');
  assert.equal(reduced.castSeries[0], 0, 'reduced motion disables cast wall lightning flash');
  assert.equal(reduced.pendingTimers, 0);
  assert.equal(reduced.pendingRaf, 0);
});

test('refresh.bell triggers 4s dawn wash and settles cleanly with zero lingering timers', () => {
  const h = createHarness({ reduceMatches: false, shaderCompileOk: true });
  try {
    const refresh = atmosphere(
      h.sky,
      () => ({ id: 'rain-desk', layers: {}, playing: false }),
      { fxCanvas: h.fx }
    );
    const stops = captureGradients(h.fx.ctx2d);
    h.stepFrame(100);
    assert.equal(h.timers.length, 0, 'resting paused state schedules no timer');
    assert.equal(h.rafQueue.length, 0, 'resting paused state schedules no rAF');

    refresh.bell();
    let maxDawn = 0;
    let now = 100;
    for (let i = 0; i < 60; i++) {
      if (!h.rafQueue.length && h.timers.length) h.flushTimer();
      if (!h.rafQueue.length) break;
      stops.length = 0;
      now += 100;
      h.stepFrame(now);
      maxDawn = Math.max(maxDawn, maxAlphaMatching(stops, 'rgba(248,218,168,'));
    }

    assert.ok(maxDawn > 0.25, 'bell triggers warm golden dawn wash inside aperture');
    assert.equal(h.timers.length, 0, 'after 4s dawn convergence, no background timer leaks');
    assert.equal(h.rafQueue.length, 0, 'after 4s dawn convergence, no rAF leaks');
  } finally {
    h.restore();
  }
});

test('paused scene morph settles to 0 fps with no lingering timers and wakes on refresh', () => {
  const h = createHarness({ reduceMatches: false, shaderCompileOk: true });
  try {
    let sceneId = 'rain-desk';
    const refresh = atmosphere(
      h.sky,
      () => ({ id: sceneId, layers: {}, playing: false }),
      { fxCanvas: h.fx }
    );
    h.stepFrame(100);
    assert.equal(h.timers.length, 0, 'initial paused render rests at 0 fps');
    assert.equal(h.rafQueue.length, 0);

    sceneId = 'fire-cabin';
    refresh();
    assert.equal(h.rafQueue.length, 1, 'refresh wakes loop for scene morph');

    let now = 100;
    let frames = 0;
    for (let i = 0; i < 30; i++) {
      if (!h.rafQueue.length && h.timers.length) h.flushTimer();
      if (!h.rafQueue.length) break;
      now += 100;
      h.stepFrame(now);
      frames++;
    }

    assert.ok(frames >= 9 && frames <= 15, `900ms morph runs ~10 steps at 100ms dt (ran ${frames})`);
    assert.equal(h.timers.length, 0, 'no timer remains once paused morph completes');
    assert.equal(h.rafQueue.length, 0, 'no rAF remains once paused morph completes');
  } finally {
    h.restore();
  }
});

test('reduced-motion static thunder glow stays centered regardless of strike side', () => {
  const h = createHarness({ reduceMatches: true, shaderCompileOk: true });
  try {
    const refresh = atmosphere(
      h.sky,
      () => ({ id: 'rain-desk', layers: { thunder: { on: true, volume: 0.8 } }, playing: false }),
      { fxCanvas: h.fx }
    );
    h.stepFrame(100);
    const centerOfLastThunder = () => h.fx.ctx2d.ops
      .filter(([op, _x, _y, r0]) => op === 'radialGradient' && r0 === 4)
      .at(-1)?.[1];

    refresh.thunder({ dist: 0.2, side: -0.7, peak: 0.9 });
    h.stepFrame(120);
    const leftX = centerOfLastThunder();

    refresh.thunder({ dist: 0.2, side: 0.7, peak: 0.9 });
    h.stepFrame(140);
    const rightX = centerOfLastThunder();

    assert.equal(leftX, 600);
    assert.equal(rightX, 600);
  } finally {
    h.restore();
  }
});

test('hidden tab clears thunder state and drops stale thunder events upon return', () => {
  const h = createHarness({ reduceMatches: false, shaderCompileOk: true });
  try {
    const refresh = atmosphere(
      h.sky,
      () => ({ id: 'rain-desk', layers: { thunder: { on: true, volume: 0.9 } }, playing: true }),
      { fxCanvas: h.fx }
    );
    const stops = captureGradients(h.fx.ctx2d);
    h.stepFrame(100);

    h.doc.hidden = true;
    h.doc.dispatch('visibilitychange');
    refresh.thunder({ dist: 0.15, side: -0.6, peak: 0.95 });
    assert.equal(h.rafQueue.length, 0, 'hidden thunder does not queue redraw');

    h.doc.hidden = false;
    stops.length = 0;
    h.doc.dispatch('visibilitychange');
    h.stepFrame(60000);
    assert.equal(maxAlphaMatching(stops, 'rgba(200,218,236,'), 0, 'stale flash is absent on visibility return');
    assert.equal(maxAlphaMatching(stops, 'rgba(203,219,238,'), 0, 'stale wall shadow is absent on visibility return');
  } finally {
    h.restore();
  }
});

test('rapid scene switch mid-morph preserves current aperture bounds without jumping', () => {
  const h = createHarness({ reduceMatches: false, shaderCompileOk: true });
  try {
    let sceneId = 'rain-desk';
    const refresh = atmosphere(
      h.sky,
      () => ({ id: sceneId, layers: {}, playing: false }),
      { fxCanvas: h.fx }
    );
    const lastRimTop = () => h.fx.ctx2d.ops.filter(([op]) => op === 'linearGradient').at(-1)?.[2];

    h.stepFrame(100);
    const rainTop = lastRimTop();

    sceneId = 'fire-cabin';
    refresh();
    let now = 200;
    h.stepFrame(now);
    for (let i = 0; i < 3; i++) {
      h.flushTimer();
      now += 100;
      h.stepFrame(now);
    }
    const midTop = lastRimTop();
    assert.ok(midTop > rainTop + 10 && midTop < 165, `mid-morph top should be near 145 (got ${midTop})`);

    sceneId = 'ocean-night';
    refresh();
    h.stepFrame(533);
    const nextTop = lastRimTop();
    assert.ok(Math.abs(nextTop - midTop) < 12, `switch mid-morph should continue smoothly from ${midTop} (got ${nextTop})`);
  } finally {
    h.restore();
  }
});
