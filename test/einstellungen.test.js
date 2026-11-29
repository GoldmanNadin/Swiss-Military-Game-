import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
  loadSettings,
  normaliseSettings,
  saveSettings,
} from '../src/ui/settings.js';

function memoryStorage(initialValue = null) {
  let value = initialValue;
  return {
    getItem: () => value,
    setItem(key, nextValue) {
      assert.equal(key, SETTINGS_KEY);
      value = nextValue;
    },
  };
}

test('ungültige Einstellungen fallen auf sichere Standardwerte zurück', () => {
  assert.deepEqual(loadSettings(memoryStorage('{ungültig')), DEFAULT_SETTINGS);
  assert.deepEqual(normaliseSettings({
    mouseSensitivity: 50,
    volume: -4,
    graphicsQuality: 'extrem',
  }), {
    mouseSensitivity: 2,
    invertY: false,
    volume: 0,
    muted: false,
    graphicsQuality: 'mittel',
  });
});

test('Einstellungen werden normalisiert gespeichert und erneut geladen', () => {
  const storage = memoryStorage();
  const saved = saveSettings({
    mouseSensitivity: '1.35',
    invertY: true,
    volume: '64',
    muted: true,
    graphicsQuality: 'hoch',
  }, storage);

  assert.deepEqual(loadSettings(storage), saved);
});
