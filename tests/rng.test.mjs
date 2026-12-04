import test from 'node:test';
import assert from 'node:assert/strict';
import { rng } from '../src/audio/rng.js';

test('rng produces identical sequences for identical and uint32-equivalent seeds', () => {
  const sampleAll = seed => {
    const r = rng(seed);
    return {
      u: Array.from({ length: 16 }, () => r()),
      range: Array.from({ length: 8 }, () => r.range(-5, 12.5)),
      int: Array.from({ length: 8 }, () => r.int(0, 10)),
      pick: Array.from({ length: 8 }, () => r.pick(['a', 'b', 'c', 'd'])),
      normal: Array.from({ length: 8 }, () => r.normal()),
      wait: Array.from({ length: 8 }, () => r.wait(1.5)),
      seeds: Array.from({ length: 8 }, () => r.seed())
    };
  };

  assert.deepEqual(sampleAll(42), sampleAll(42));
  assert.deepEqual(sampleAll(-1), sampleAll(0xffffffff));
  assert.deepEqual(sampleAll(0), sampleAll(2 ** 32));
  assert.notDeepEqual(sampleAll(1), sampleAll(2));
});

test('rng helper methods satisfy domain and distribution bounds', () => {
  const r = rng(2026);
  const intHits = new Set();
  const pickList = ['rain', 'wind', 'fire', 'ocean'];
  const pickHits = new Set();
  const waitSamples = [];
  let sawPosNormal = false;
  let sawNegNormal = false;

  for (let i = 0; i < 1000; i++) {
    const u = r();
    assert.ok(Number.isFinite(u) && u >= 0 && u < 1, `next() out of [0,1): ${u}`);

    const x = r.range(-3.5, 7.25);
    assert.ok(Number.isFinite(x) && x >= -3.5 && x < 7.25, `range() out of bounds: ${x}`);

    const n = r.int(-2, 4);
    assert.ok(Number.isInteger(n) && n >= -2 && n <= 4, `int() out of [-2,4]: ${n}`);
    intHits.add(n);

    const p = r.pick(pickList);
    assert.ok(pickList.includes(p), `pick() unexpected value: ${p}`);
    pickHits.add(p);

    const g = r.normal();
    assert.ok(Number.isFinite(g), `normal() non-finite: ${g}`);
    if (g > 0) sawPosNormal = true;
    if (g < 0) sawNegNormal = true;

    const w = r.wait(2.5);
    assert.ok(Number.isFinite(w) && w >= 0, `wait() invalid: ${w}`);
    waitSamples.push(w);

    const s = r.seed();
    assert.ok(Number.isInteger(s) && s >= 0 && s <= 0xffffffff, `seed() not uint32: ${s}`);
  }

  assert.equal(intHits.size, 7);
  assert.equal(pickHits.size, pickList.length);
  assert.ok(sawPosNormal && sawNegNormal);
  assert.ok(waitSamples.some(w => w > 0), 'wait() must produce positive intervals');
  assert.ok(new Set(waitSamples).size > 100, 'wait() must vary across draws');

  const slow = rng(2026);
  const fast = rng(2026);
  for (let i = 0; i < 32; i++) {
    const wSlow = slow.wait(2);
    const wFast = fast.wait(4);
    assert.ok(wSlow > 0 && wFast > 0);
    assert.ok(Math.abs(wSlow - 2 * wFast) < 1e-12, `wait() should scale inversely with rate: ${wSlow} vs ${wFast}`);
  }
});
