import test from 'node:test';
import assert from 'node:assert/strict';
import { translate } from '../src/i18n.js';
import { instruments, modes, layerParams, controls, sceneIds } from '../src/state.js';

test('translate returns zh/en strings, defaults non-en locales to zh, and falls back to key', () => {
  assert.equal(translate('zh', 'rain-desk'), '雨夜书桌');
  assert.equal(translate('en', 'rain-desk'), 'Rainy desk');
  assert.equal(translate(undefined, 'rain-desk'), '雨夜书桌');
  assert.equal(translate('', 'rain-desk'), '雨夜书桌');
  assert.equal(translate('ja', 'rain-desk'), '雨夜书桌');

  assert.equal(translate('zh', 'non-existent-key'), 'non-existent-key');
  assert.equal(translate('en', 'non-existent-key'), 'non-existent-key');
});

test('all state-defined scenes, modes, instruments, layers, params, user-visible fields, and enum controls have zh and en copy', () => {
  const userVisibleStateFields = [
    'master',
    'on',
    'volume',
    'bpm',
    'swing',
    'warmth',
    'tape',
    'reverb',
    'drumStrength',
    'customTape',
    'distance'
  ];
  const stateKeys = new Set([
    ...sceneIds,
    ...modes,
    ...instruments,
    ...Object.keys(layerParams),
    ...Object.values(layerParams).flatMap(params => Object.keys(params)),
    ...Object.values(controls).flat(),
    ...userVisibleStateFields,
    'light',
    'standard'
  ]);

  for (const key of stateKeys) {
    const zh = translate('zh', key);
    const en = translate('en', key);
    assert.ok(typeof zh === 'string' && zh.length > 0 && zh !== key, `missing zh translation for "${key}"`);
    assert.ok(typeof en === 'string' && en.length > 0 && en !== key, `missing en translation for "${key}"`);
  }
});
