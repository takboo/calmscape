import test from 'node:test';
import assert from 'node:assert/strict';
import { rng } from '../src/audio/rng.js';
import { harmony } from '../src/audio/music/theory.js';

const noteNames = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const labelPattern = /^(C|D♭|D|E♭|E|F|G♭|G|A♭|A|B♭|B) (Major|Dorian|Minor) · (C|D♭|D|E♭|E|F|G♭|G|A♭|A|B♭|B)(m7♭5|m7|m9|maj7|maj9|13sus|7sus|7|9)$/;

test('harmony is deterministic for identical seeds and styles', () => {
  const run = (seed, style) => {
    const h = harmony(rng(seed));
    return Array.from({ length: 64 }, (_, bar) => h(bar, style));
  };

  assert.deepEqual(run(7, 'ambient-focus'), run(7, 'ambient-focus'));
  assert.deepEqual(run(19, 'lofi-chill'), run(19, 'lofi-chill'));
  assert.notDeepEqual(run(7, 'ambient-focus'), run(8, 'ambient-focus'));
});

test('harmony enforces voicing range, voice-leading spacing, bass, pentatonic melody, and label format', () => {
  const styles = ['ambient-focus', 'lofi-chill', 'piano-night'];

  for (let seed = 1; seed <= 12; seed++) {
    for (const style of styles) {
      const h = harmony(rng(seed));
      for (let bar = 0; bar < 96; bar++) {
        const chord = h(bar, style);

        assert.ok(Array.isArray(chord.notes) && chord.notes.length === 3);
        for (let i = 0; i < chord.notes.length; i++) {
          const n = chord.notes[i];
          assert.ok(Number.isInteger(n) && n >= 52 && n <= 71, `note out of E3-B4: ${n}`);
          if (i > 0) {
            const minGap = chord.notes[i - 1] < 55 ? 5 : 2;
            assert.ok(
              n - chord.notes[i - 1] >= minGap,
              `spacing violation [${chord.notes}] at seed=${seed} style=${style} bar=${bar}`
            );
          }
        }

        assert.ok(Number.isInteger(chord.bass) && chord.bass >= 36 && chord.bass <= 47);

        const match = labelPattern.exec(chord.label);
        assert.ok(match, `unexpected label format: ${chord.label}`);
        const rootPc = noteNames.indexOf(match[3]);
        const quality = match[4];
        assert.equal(chord.bass, 36 + rootPc);

        const isMinor = quality.startsWith('m') && !quality.startsWith('maj');
        const pent = isMinor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9];
        assert.ok(Array.isArray(chord.melody) && chord.melody.length > 0);
        for (const m of chord.melody) {
          assert.ok(Number.isInteger(m) && m >= 72 && m <= 84, `melody out of C5-C6: ${m}`);
          assert.ok(pent.includes((m - rootPc) % 12), `melody ${m} not in pentatonic for ${chord.label}`);
        }
      }
    }
  }
});

test('harmony modulates via a 2-bar ii7-V9 bridge to a fifth-related key at bar 30', () => {
  const modulatingCases = [
    { seed: 1, fromKey: 'G♭', toKey: 'B' },
    { seed: 6, fromKey: 'F', toKey: 'B♭' },
    { seed: 10, fromKey: 'F', toKey: 'C' },
    { seed: 12, fromKey: 'D', toKey: 'A' },
    { seed: 15, fromKey: 'D', toKey: 'A' }
  ];
  const stayingSeeds = [2, 3, 4, 5, 7];

  for (const { seed, fromKey, toKey } of modulatingCases) {
    const h = harmony(rng(seed));
    const bars = Array.from({ length: 34 }, (_, bar) => h(bar, 'lofi-chill'));
    const fromIdx = noteNames.indexOf(fromKey);
    const toIdx = noteNames.indexOf(toKey);
    const delta = (toIdx - fromIdx + 12) % 12;
    assert.ok(delta === 5 || delta === 7, `expected fifth modulation, got delta=${delta}`);

    const m29 = labelPattern.exec(bars[29].label);
    const m30 = labelPattern.exec(bars[30].label);
    const m31 = labelPattern.exec(bars[31].label);
    const m32 = labelPattern.exec(bars[32].label);
    const m33 = labelPattern.exec(bars[33].label);

    assert.equal(m29[1], fromKey);
    assert.equal(m30[1], fromKey);
    assert.equal(m30[3], noteNames[(toIdx + 2) % 12]);
    assert.equal(m30[4], 'm7');
    assert.equal(m31[1], fromKey);
    assert.equal(m31[3], noteNames[(toIdx + 7) % 12]);
    assert.equal(m31[4], '9');
    assert.equal(m32[1], toKey, `seed=${seed} must enter ${toKey} at bar 32`);
    assert.equal(m33[1], toKey);
  }

  for (const seed of stayingSeeds) {
    const h = harmony(rng(seed));
    const bars = Array.from({ length: 34 }, (_, bar) => h(bar, 'lofi-chill'));
    const key29 = labelPattern.exec(bars[29].label)[1];
    for (const bar of [30, 31, 32, 33]) {
      assert.equal(
        labelPattern.exec(bars[bar].label)[1],
        key29,
        `seed=${seed} should stay in ${key29} at bar ${bar}`
      );
    }
  }
});
