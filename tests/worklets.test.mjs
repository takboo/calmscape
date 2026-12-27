import test, {after} from 'node:test';
import assert from 'node:assert/strict';

// Import the same module and PRNG as the browser, supplying only worklet globals.
const registry = new Map();
for (const key of ['AudioWorkletProcessor', 'registerProcessor', 'currentFrame', 'sampleRate']) {
  const prior = Object.getOwnPropertyDescriptor(globalThis, key);
  after(() => {
    if (prior) Object.defineProperty(globalThis, key, prior);
    else delete globalThis[key];
  });
}
globalThis.AudioWorkletProcessor = class { port = {}; };
globalThis.registerProcessor = (id, processor) => registry.set(id, processor);
await import('../src/audio/worklets/noise-processor.js');

function worklet(name, seed = 17, sampleRate = 48000, blockSize = 128) {
  let frame = 0;
  const Processor = registry.get('calmscape-' + name);
  const node = new Processor({ processorOptions: { seed } });
  const defaultRate = Processor.parameterDescriptors?.find(p => p.name === 'rate')?.defaultValue;
  function render(blocks, rate = defaultRate) {
    const left = new Float32Array(blocks * blockSize), right = new Float32Array(blocks * blockSize);
    for (let i = 0; i < left.length; i += blockSize) {
      const output = [[left.subarray(i, i + blockSize), right.subarray(i, i + blockSize)]];
      const value = typeof rate === 'function' ? rate(i / sampleRate) : rate;
      const params = value === undefined ? {} : { rate: Float32Array.of(value) };
      globalThis.currentFrame = frame;
      globalThis.sampleRate = sampleRate;
      assert.equal(node.process([], output, params), true);
      frame += blockSize;
    }
    return [left, right];
  }
  return { render, defaultRate, port: node.port };
}

test('bubbles default to silence without advancing the seeded sequence', () => {
  const { render, defaultRate } = worklet('bubbles');
  assert.equal(defaultRate, 0);
  for (const channel of render(20)) assert.ok(channel.every(x => x === 0));
  const first = render(64, 230);
  assert.deepEqual(first, worklet('bubbles').render(64, 230));
  assert.notDeepEqual(first, worklet('bubbles', 23).render(64, 230));
});

test('a near-zero rate cannot strand the next bubble or cut off the current one', () => {
  const { render } = worklet('bubbles');
  const [left, right] = render(12, t => t === 0 ? 1e-20 : 0);
  // Seed 17, isolated bubble from the original exponential envelope at 48 kHz.
  for (const [frame, l, r] of [
    [0, 0, 0], [1, .003732255, .000766842], [28, -.287784368, -.059129130],
    [29, -.284946769, -.058546111], [256, .119538344, .024560746], [1024, .005420409, .001113695]
  ]) {
    assert.ok(Math.abs(left[frame] - l) < 1e-7 && Math.abs(right[frame] - r) < 1e-7);
  }
  for (const channel of render(20, 0)) assert.ok(channel.every(x => x === 0));
  // The next seeded exponential interval is 1.43055 events. At 240/s,
  // the first non-zero sample follows the zero-attack sample at index 286.
  for (const channel of render(4, 240)) assert.equal(channel.findIndex(x => x !== 0), 287);
});

test('changing flow preserves the fraction of the interval already elapsed', () => {
  const { render } = worklet('bubbles');
  render(1, 240);
  render(16, 0);
  // 128 frames consumed 0.64 of seed 17's 1.43055 events before the pause.
  const expected = Math.ceil((1.43055 - .64) * 48000 / 120);
  for (const channel of render(4, 120)) assert.equal(channel.findIndex(x => x !== 0), expected);
});

test('bubble tails finish even when a render block is shorter than 64 frames', () => {
  const { render } = worklet('bubbles', 17, 48000, 32);
  render(1, 1);
  for (const channel of render(100, 0)) {
    assert.ok(channel.subarray(0, 32).some(x => Math.abs(x) > .01));
    assert.ok(channel.subarray(2048).every(x => x === 0));
  }
});

test('bubbles resume reproducibly after a 0.2 s time-constant fade to silence', () => {
  for (const sr of [44100, 48000]) {
    const cycle = () => {
      const { render } = worklet('bubbles', 17, sr);
      const blocks = seconds => Math.ceil(seconds * sr / 128);
      const rise = t => 230 * (1 - Math.exp(-t / .2));
      render(blocks(2), rise);
      const paused = render(blocks(6), t => 230 * Math.exp(-t / .2));
      for (const channel of paused) assert.ok(channel.subarray(-sr).every(x => x === 0));
      const resumed = render(blocks(1), rise);
      for (const channel of resumed) {
        assert.ok(channel.every(Number.isFinite));
        assert.ok(channel.subarray(0, sr / 4).some(x => Math.abs(x) > .01));
        assert.ok(channel.subarray(-sr / 4).some(x => Math.abs(x) > .01));
      }
      return resumed;
    };
    assert.deepEqual(cycle(), cycle());
  }
});

test('overlapping impulses preserve onset, stereo, seeded excitation and fractional tails', () => {
  const { port, render } = worklet('impulses');
  port.onmessage({ data: [[128, 1200, 2, .7, .1, 10, 20]] });
  port.onmessage({ data: [[60, 2800, 3, -1, .2, 8.2, 16.35]] });
  const [left, right] = render(3);
  assert.equal(left.findIndex(x => x !== 0), 60);
  assert.equal(right.findIndex(x => x !== 0), 128);
  assert.ok(Math.abs(left[132] - .002978866) < 1e-8);
  assert.ok(Math.abs(right[132] - .009044266) < 1e-8);
  for (const channel of [left, right]) assert.equal(channel.findLastIndex(x => x !== 0), 257);
});
