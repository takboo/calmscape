import test from 'node:test';
import assert from 'node:assert/strict';
import {
  instruments,
  modes,
  layerParams,
  controls,
  sceneIds,
  db,
  level,
  sliderFor,
  musicMode,
  scene,
  merge
} from '../src/state.js';

test('db, level, and sliderFor maintain perceptual gain curve invariants', () => {
  assert.equal(db(0), 1);
  assert.ok(Math.abs(db(-20) - 0.1) < 1e-12);
  assert.ok(Math.abs(db(-50) - 10 ** -2.5) < 1e-12);

  assert.equal(level(0), 0);
  assert.equal(level(1), 1);
  assert.ok(Math.abs(level(0.5) - db(-25)) < 1e-12);

  let prev = level(0);
  for (let i = 1; i <= 20; i++) {
    const cur = level(i / 20);
    assert.ok(cur > prev, `level should be strictly increasing at step ${i}`);
    prev = cur;
  }

  assert.equal(sliderFor(0), 0);
  assert.equal(sliderFor(-0.5), 0);
  assert.equal(sliderFor(2), 1);
  assert.equal(sliderFor(db(-60)), 0);

  for (const v of [0.05, 0.25, 0.5, 0.7, 1]) {
    assert.ok(Math.abs(sliderFor(level(v)) - v) < 1e-12);
  }
});

test('musicMode builds expected presets for all modes', () => {
  const expected = {
    'ambient-focus': { bpm: 56, active: ['pad', 'epiano', 'melody'] },
    'lofi-chill': { bpm: 72, active: instruments },
    'piano-night': { bpm: 64, active: ['epiano', 'bass'] },
    off: { bpm: 56, active: [] }
  };
  const expectedVolumes = {
    epiano: 1 - 14 / 50,
    pad: 1 - 18 / 50,
    bass: 1 - 16 / 50,
    drums: 1 - 22 / 50,
    melody: 1 - 22 / 50
  };

  assert.deepEqual(modes, Object.keys(expected));
  assert.deepEqual(instruments, Object.keys(expectedVolumes));

  for (const mode of modes) {
    const preset = musicMode(mode);
    assert.equal(preset.mode, mode);
    assert.equal(preset.bpm, expected[mode].bpm);
    assert.equal(preset.volume, 0.4);
    assert.equal(preset.swing, 0.56);
    assert.equal(preset.warmth, 0.6);
    assert.equal(preset.tape, 0.4);
    assert.equal(preset.reverb, 0.55);
    assert.equal(preset.drumStrength, 'light');
    assert.equal(preset.customId, '');
    assert.equal(preset.customTape, true);

    for (const id of instruments) {
      assert.equal(preset.voices[id].on, expected[mode].active.includes(id));
      assert.ok(Math.abs(preset.voices[id].volume - expectedVolumes[id]) < 1e-12);
    }
  }
});

test('scene builds all built-in scenes, defaults, and unknown-id fallback', () => {
  const defaultScene = scene();
  assert.equal(defaultScene.id, 'rain-desk');
  assert.deepEqual(defaultScene, scene('rain-desk'));

  const expected = {
    'rain-desk': { mode: 'ambient-focus', volume: 0.42, active: { rain: 0.42, thunder: 0.4 } },
    'fire-cabin': { mode: 'piano-night', volume: 0.4, active: { fire: 0.45, wind: 0.15 } },
    'ocean-night': { mode: 'ambient-focus', volume: 0.4, active: { ocean: 0.42, night: 0.3 } },
    'forest-stream': { mode: 'off', volume: 0.4, active: { stream: 0.5, wind: 0.1 } },
    'deep-focus': { mode: 'off', volume: 0.4, active: { noise: 0.45 } },
    'classic-lofi': { mode: 'lofi-chill', volume: 0.5, active: { rain: 0.25 } }
  };

  assert.deepEqual(sceneIds, Object.keys(expected));

  for (const id of sceneIds) {
    const s = scene(id);
    assert.equal(s.id, id);
    assert.equal(s.master, sliderFor(0.7));
    assert.equal(s.muted, false);
    assert.deepEqual(s.custom, []);
    assert.equal(s.music.mode, expected[id].mode);
    assert.equal(s.music.volume, expected[id].volume);

    for (const layerKey of Object.keys(layerParams)) {
      const wantOn = layerKey in expected[id].active;
      assert.equal(s.layers[layerKey].on, wantOn, `${id}.${layerKey}.on`);
      assert.equal(s.layers[layerKey].volume, wantOn ? expected[id].active[layerKey] : 0.5);
    }
  }

  assert.equal(scene('fire-cabin').layers.wind.pitch, 0.15);
  assert.equal(scene('rain-desk').layers.wind.pitch, layerParams.wind.pitch);

  // Unknown id falls back to index 0 ('rain-desk') mix while preserving passed id
  const unknown = scene('non-existent');
  assert.equal(unknown.id, 'non-existent');
  assert.deepEqual(unknown.music, defaultScene.music);
  assert.deepEqual(unknown.layers, defaultScene.layers);
});

test('merge clones base safely on invalid patch and isolates mutations', () => {
  const base = scene('rain-desk');
  for (const patch of [null, undefined, 42, 'bad', false]) {
    const out = merge(base, patch);
    assert.deepEqual(out, base);
    assert.notEqual(out, base);
    out.layers.rain.intensity = 0.99;
    assert.equal(base.layers.rain.intensity, 0.5);
  }
});

test('merge preserves partial legacy saves, ignores unknown keys and wrong types, and clamps numbers', () => {
  const base = scene('rain-desk');
  const out = merge(base, {
    unknownTop: 'drop-me',
    master: 1.8,
    muted: 'not-a-bool',
    music: {
      bpm: 140,
      swing: 0.2,
      warmth: -0.5,
      tape: Number.NaN,
      reverb: Number.POSITIVE_INFINITY,
      volume: Number.NEGATIVE_INFINITY,
      extraMusicField: 123,
      voices: {
        epiano: { volume: 0.9 },
        unknownVoice: { on: true, volume: 0.5 }
      }
    },
    layers: {
      rain: { intensity: 0.85 },
      thunder: { frequency: 'frequent' },
      noise: { color: 'pink', brightness: 0.3 }
    }
  });

  assert.equal('unknownTop' in out, false);
  assert.equal(out.master, 1);
  assert.equal(out.muted, false);

  assert.equal(out.music.bpm, 90);
  assert.equal(out.music.swing, 0.5);
  assert.equal(out.music.warmth, 0);
  assert.equal(out.music.tape, base.music.tape);
  assert.equal(out.music.reverb, base.music.reverb);
  assert.equal(out.music.volume, base.music.volume);
  assert.equal('extraMusicField' in out.music, false);

  // Untouched nested siblings remain intact
  assert.equal(out.music.voices.epiano.volume, 0.9);
  assert.equal(out.music.voices.epiano.on, base.music.voices.epiano.on);
  assert.equal('unknownVoice' in out.music.voices, false);
  assert.equal(out.layers.rain.intensity, 0.85);
  assert.equal(out.layers.rain.proximity, base.layers.rain.proximity);
  assert.equal(out.layers.rain.on, base.layers.rain.on);
  assert.equal(out.layers.thunder.frequency, 'frequent');
  assert.equal(out.layers.noise.color, 'pink');
  assert.equal(out.layers.noise.brightness, 0.3);

  // Lower bound for bpm and upper bound for swing
  const lowHigh = merge(base, { music: { bpm: 10, swing: 0.99 } });
  assert.equal(lowHigh.music.bpm, 50);
  assert.equal(lowHigh.music.swing, 0.62);
});

test('merge validates enums (controls & music.mode) and sanitizes custom audio entries', () => {
  const base = scene('rain-desk');
  const out = merge(base, {
    music: { mode: 'invalid-mode' },
    layers: {
      thunder: { frequency: 'always' },
      noise: { color: 'green' }
    },
    custom: [
      null,
      { name: 'missing-id', on: true },
      { id: 123, name: 'numeric-id' },
      { id: 'clip-1', name: 'Cafe', on: true, volume: 1.5, distance: -0.2, extra: 'drop' },
      { id: 'clip-2' }
    ]
  });

  assert.equal(out.music.mode, base.music.mode);
  assert.equal(out.layers.thunder.frequency, base.layers.thunder.frequency);
  assert.equal(out.layers.noise.color, base.layers.noise.color);
  assert.ok(controls.frequency.includes(out.layers.thunder.frequency));
  assert.ok(controls.color.includes(out.layers.noise.color));

  assert.deepEqual(out.custom, [
    { id: 'clip-1', name: 'Cafe', on: true, volume: 1, distance: 0 },
    { id: 'clip-2', name: '', on: false, volume: 0.5, distance: 0 }
  ]);

  // Valid mode change succeeds; non-array custom preserves base.custom;
  // drumStrength is not enum-filtered by merge() (any string survives, non-string rejected).
  const validMode = merge(
    { ...base, custom: [{ id: 'keep', name: 'Keep', on: false, volume: 0.5, distance: 0 }] },
    { music: { mode: 'lofi-chill', drumStrength: 'heavy' }, custom: 'not-an-array' }
  );
  assert.equal(validMode.music.mode, 'lofi-chill');
  assert.equal(validMode.music.drumStrength, 'heavy');
  assert.deepEqual(validMode.custom, [{ id: 'keep', name: 'Keep', on: false, volume: 0.5, distance: 0 }]);

  const badDrumType = merge(base, { music: { drumStrength: 123 } });
  assert.equal(badDrumType.music.drumStrength, base.music.drumStrength);
});
