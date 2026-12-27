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
  restoreMix,
  readScenes,
  activateScene,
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

const originalLayers = {
  rain: { intensity: 0.5, proximity: 0.3 }, thunder: { frequency: 'occasional' },
  wind: { intensity: 0.5, pitch: 0.35 }, ocean: { size: 0.55, distance: 0.5 },
  fire: { intensity: 0.6, crackle: 0.45 }, stream: { flow: 0.5 },
  night: { population: 0.45, distance: 0.65 }, noise: { color: 'brown', brightness: 0.65 }
};

test('scene builds all built-in scenes, defaults, and unknown-id fallback', () => {
  const defaultScene = scene();
  assert.equal(defaultScene.id, 'rain-desk');
  assert.deepEqual(defaultScene, scene('rain-desk'));
  assert.deepEqual(layerParams, originalLayers);

  const rainy = {
    rain: { volume: 0.5, intensity: 0.69, proximity: 0.09 },
    thunder: { volume: 0.39, frequency: 'occasional' },
    wind: { volume: 0.63, intensity: 0.56, pitch: 0.3 },
    ocean: { volume: 0.51, size: 0.54, distance: 0.58 },
    fire: { volume: 0.46, intensity: 0.6, crackle: 0.37 },
    stream: { volume: 0.42, flow: 0.42 },
    night: { volume: 0.72, population: 0.45, distance: 0.67 },
    noise: { volume: 0.36, color: 'brown', brightness: 0.37 }
  };
  const expected = {
    'rain-desk': { mode: 'ambient-focus', volume: 0.47, ambience: 0.55, active: ['rain', 'thunder'], layers: rainy },
    'fire-cabin': { mode: 'piano-night', volume: 0.4, ambience: 1, active: ['fire', 'wind'],
      layers: { fire: { volume: 0.45 }, wind: { volume: 0.15, pitch: 0.15 } } },
    'ocean-night': { mode: 'ambient-focus', volume: 0.42, ambience: 1, active: ['ocean', 'night'],
      layers: { ocean: { volume: 0.42 }, night: { volume: 0.3 } } },
    'forest-stream': { mode: 'off', volume: 0.4, ambience: 1, active: ['stream', 'wind'], layers: { wind: { volume: 0.1 } } },
    'deep-focus': { mode: 'off', volume: 0.4, ambience: 1, active: ['noise'], layers: { noise: { volume: 0.45 } } },
    'classic-lofi': { mode: 'lofi-chill', volume: 0.47, ambience: 0.51, active: ['rain'], layers: rainy }
  };

  assert.deepEqual(sceneIds, Object.keys(expected));

  for (const id of sceneIds) {
    const s = scene(id);
    assert.equal(s.id, id);
    assert.equal(s.master, sliderFor(0.7));
    assert.equal(s.muted, false);
    assert.equal(s.spatial, false);
    assert.deepEqual(s.custom, []);
    const want = expected[id];
    assert.equal(s.ambience, want.ambience);
    assert.deepEqual(s.music, { ...musicMode(want.mode), volume: want.volume });

    for (const [key, params] of Object.entries(originalLayers)) {
      assert.deepEqual(s.layers[key], {
        on: want.active.includes(key), volume: 0.5, ...params, ...want.layers[key]
      }, `${id}.${key}`);
    }
  }

  // Unknown id falls back to index 0 ('rain-desk') mix while preserving passed id
  for (const id of ['non-existent', 'constructor']) {
    assert.deepEqual(scene(id), { ...defaultScene, id });
  }
});

test('restoreMix uses fresh presets without a save and unity gain for pre-ambience mixes only', () => {
  for (const missing of [undefined, null, false, 42, 'bad', []]) {
    assert.deepEqual(restoreMix(missing), scene());
  }
  for (const [id, mode, volume, rain, thunder] of [
    ['rain-desk', 'ambient-focus', 0.42, 0.42, true],
    ['classic-lofi', 'lofi-chill', 0.5, 0.25, false]
  ]) {
    const layers = Object.fromEntries(Object.entries(originalLayers).map(([key, params]) =>
      [key, { on: false, volume: 0.5, ...params }]));
    layers.rain = { ...layers.rain, on: true, volume: rain };
    if (thunder) layers.thunder = { ...layers.thunder, on: true, volume: 0.4 };
    const legacy = {
      id, master: 0.67, muted: true, music: { ...musicMode(mode), volume }, layers,
      custom: [{ id: 'local', name: 'Cafe', on: true, volume: 0.32, distance: 0.1 }]
    };
    const restored = restoreMix(structuredClone(legacy));
    assert.deepEqual(restored, { ...legacy, spatial: false, ambience: 1 });
    assert.equal(level(restored.ambience), 1);

    const oldItem = { key: 'user-old', name: 'Old', mix: legacy };
    const newItem = { key: 'user-new', name: 'New', mix: { ...scene(id), ambience: 0 } };
    const file = JSON.parse(JSON.stringify({ version: 1, scenes: [oldItem, newItem] }));
    assert.deepEqual(readScenes(file.scenes), [{ ...oldItem, mix: restored }, newItem]);
    assert.deepEqual(file.scenes, [oldItem, newItem]);

    // The very same data used as render overrides must inherit the selected scene's gain.
    assert.equal(merge(scene(id), legacy).ambience, scene(id).ambience);
  }
});

test('ambience accepts finite sliders only, clamps at both ends and leaves the rest of the mix alone', () => {
  const base = scene('classic-lofi');
  for (const [value, expected] of [[-0.1, 0], [0, 0], [0.34, 0.34], [1, 1], [2, 1]]) {
    assert.deepEqual(restoreMix({ id: base.id, ambience: value }), { ...base, ambience: expected });
  }
  for (const ambience of [null, false, true, '0.1', [], {}, NaN, Infinity, -Infinity]) {
    assert.deepEqual(restoreMix({ id: base.id, ambience }), base);
  }
  assert.deepEqual(restoreMix({ id: 'user-42', ambience: 0 }), { ...scene(), id: 'user-42', ambience: 0 });
  assert.deepEqual(restoreMix({ id: 42, ambience: 0.3 }), { ...scene(), ambience: 0.3 });
});

test('spatial audio is opt-in for legacy mixes and only accepts booleans on restore', () => {
  const clip = { id: 'local', name: 'Cafe', on: true, volume: 0.32, distance: 0.1 };
  const legacy = { master: 0.67, layers: { rain: { volume: 0.23 } }, custom: [clip] };
  const restored = merge(scene(), legacy);
  assert.equal(restored.spatial, false);
  assert.equal(restored.master, legacy.master);
  assert.equal(restored.layers.rain.volume, 0.23);
  assert.deepEqual(restored.custom, [clip]);

  const enabled = merge(restored, { spatial: true });
  assert.deepEqual(enabled, { ...restored, spatial: true });
  assert.deepEqual(merge(scene(), JSON.parse(JSON.stringify(enabled))), enabled);
  assert.deepEqual(merge(enabled, { spatial: false }), restored);
  for (const spatial of [1, 0, 'true', 'false', null, [], {}]) {
    assert.equal(merge(restored, { spatial }).spatial, false);
    assert.equal(merge(enabled, { spatial }).spatial, true);
  }
});

test('ambience follows each saved or built-in scene while spatial, master and mute stay global', () => {
  const current = merge(scene(), { spatial: true, master: 0.39, muted: true, ambience: 0.27 });
  const saved = merge(scene('fire-cabin'), { ambience: 0.13, layers: { fire: { volume: 0.18 } } });
  const local = JSON.parse(JSON.stringify({ mix: current, saved: [{ key: 'user-1', name: 'Cabin', mix: saved }] }));
  const resumed = restoreMix(local.mix);
  assert.deepEqual(resumed, current);
  const quiet = activateScene(resumed, 'deep-focus');
  assert.deepEqual(quiet, { ...scene('deep-focus'), spatial: true, master: 0.39, muted: true });

  const [item] = readScenes(local.saved);
  const savedMix = item.mix;
  assert.deepEqual(savedMix, saved);
  const recalled = activateScene(quiet, item.key, savedMix);
  assert.deepEqual(recalled, { ...saved, id: 'user-1', spatial: true, master: 0.39, muted: true });
  assert.equal(savedMix.spatial, false);
  assert.deepEqual(activateScene(recalled, 'classic-lofi'), {
    ...scene('classic-lofi'), spatial: true, master: 0.39, muted: true
  });

  const clip = { id: 'clip', name: 'Park', on: true, volume: 0.41, distance: 0.2 };
  const off = activateScene(merge(scene(), { custom: [clip] }), 'user-2', recalled);
  assert.equal(off.spatial, false);
  assert.deepEqual(off.custom, [{ ...clip, on: false }]);
  assert.deepEqual(recalled.custom, []);
});

test('merge clones base safely on invalid patch and isolates mutations', () => {
  const base = scene('rain-desk');
  for (const patch of [null, undefined, 42, 'bad', false]) {
    const out = merge(base, patch);
    assert.deepEqual(out, base);
    assert.notEqual(out, base);
    out.layers.rain.intensity = 0.99;
    assert.equal(base.layers.rain.intensity, 0.69);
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
