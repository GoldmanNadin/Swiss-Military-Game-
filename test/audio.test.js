import assert from 'node:assert/strict';
import test from 'node:test';
import { AudioManager } from '../src/audio/audio-manager.js';
import { playClick, playGunshot, playHit, playMiss } from '../src/audio/sounds.js';
import {
  AUDIO_SETTINGS_KEY,
  DEFAULT_AUDIO_SETTINGS,
  readAudioSettings,
} from '../src/audio/settings.js';
import { SETTINGS_KEY } from '../src/ui/settings.js';

function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem(key, value) {
      data[key] = String(value);
    },
    removeItem(key) {
      delete data[key];
    },
    data,
  };
}

function audioParam(initial) {
  return {
    value: initial,
    setValueAtTime(value) { this.value = value; },
    exponentialRampToValueAtTime(value) { this.value = value; },
  };
}

function fakeNode() {
  return {
    connect(destination) { return destination; },
    disconnect() {},
  };
}

class FakeAudioContext {
  constructor() {
    this.sampleRate = 8000;
    this.currentTime = 0;
    this.destination = {};
    this.state = 'suspended';
    this.sources = 0;
  }

  resume() {
    this.state = 'running';
    return Promise.resolve();
  }

  createBuffer(_channels, length) {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  }

  createBufferSource() {
    this.sources += 1;
    return { ...fakeNode(), start() {}, stop() {}, loop: false };
  }

  createBiquadFilter() {
    return {
      ...fakeNode(),
      type: 'lowpass',
      frequency: audioParam(440),
      Q: audioParam(1),
    };
  }

  createGain() {
    return { ...fakeNode(), gain: audioParam(1) };
  }

  createOscillator() {
    return { ...fakeNode(), frequency: audioParam(440), start() {}, stop() {} };
  }
}

function localBus() {
  const handlers = new Map();
  return {
    on(type, handler) {
      if (!handlers.has(type)) handlers.set(type, new Set());
      handlers.get(type).add(handler);
      return () => handlers.get(type).delete(handler);
    },
    emit(type, payload) {
      handlers.get(type)?.forEach((handler) => handler(payload));
    },
  };
}

test('AudioContext entsteht erst bei der ersten Eingabe', () => {
  const target = new EventTarget();
  let constructed = 0;
  const manager = new AudioManager({
    target,
    storage: memoryStorage(),
    busOn: () => () => {},
    contextFactory() {
      constructed += 1;
      return FakeAudioContext;
    },
    sounds: {},
  });
  manager.install();

  assert.equal(constructed, 0);
  assert.equal(manager.unlocked, false);
  target.dispatchEvent(new Event('pointerdown'));
  assert.equal(constructed, 1);
  assert.equal(manager.context.state, 'running');
  target.dispatchEvent(new Event('keydown'));
  target.dispatchEvent(new Event('click'));
  assert.equal(constructed, 1);
  manager.dispose();
});

test('Lautstärke und Stummschaltung verwenden die gemeinsamen UI-Einstellungen', () => {
  const storage = memoryStorage();
  const manager = new AudioManager({
    storage,
    target: new EventTarget(),
    busOn: () => () => {},
  });

  assert.deepEqual(manager.settings, { ...DEFAULT_AUDIO_SETTINGS });
  assert.deepEqual(manager.setMasterVolume(1.4), { masterVolume: 1, muted: false });
  assert.deepEqual(manager.setMuted(true), { masterVolume: 1, muted: true });
  assert.deepEqual(
    { volume: JSON.parse(storage.data[SETTINGS_KEY]).volume, muted: JSON.parse(storage.data[SETTINGS_KEY]).muted },
    { volume: 100, muted: true },
  );
  assert.equal(storage.data[AUDIO_SETTINGS_KEY], undefined);

  const restored = new AudioManager({
    storage,
    target: new EventTarget(),
    busOn: () => () => {},
  });
  assert.deepEqual(restored.settings, { masterVolume: 1, muted: true });
  restored.dispose();
  manager.dispose();
});

test('alter Audio-Schlüssel wird genau einmal in die UI-Einstellungen migriert', () => {
  const storage = memoryStorage({
    [AUDIO_SETTINGS_KEY]: JSON.stringify({ masterVolume: 0.35, muted: true }),
  });

  assert.deepEqual(readAudioSettings(storage), { masterVolume: 0.35, muted: true });
  assert.deepEqual(
    { volume: JSON.parse(storage.data[SETTINGS_KEY]).volume, muted: JSON.parse(storage.data[SETTINGS_KEY]).muted },
    { volume: 35, muted: true },
  );
  assert.equal(storage.data[AUDIO_SETTINGS_KEY], undefined);
});

test('Ereignisse spielen den passenden Klang und vor der Freigabe nichts', () => {
  const bus = localBus();
  const played = [];
  const manager = new AudioManager({
    storage: memoryStorage(),
    target: new EventTarget(),
    busOn: bus.on,
    contextFactory: () => FakeAudioContext,
    sounds: {
      gunshot: () => played.push('gunshot'),
      hit: () => played.push('hit'),
      miss: () => played.push('miss'),
      click: () => played.push('click'),
    },
  });
  manager.install();

  bus.emit('shot:fired', { shotId: 'vor-der-freigabe' });
  assert.deepEqual(played, []);

  manager.unlock();
  bus.emit('shot:fired', { shotId: 's1' });
  bus.emit('hit:confirmed', { shotId: 's1' });
  bus.emit('shot:missed', { shotId: 's2' });
  bus.emit('ui:click', {});
  assert.deepEqual(played, ['gunshot', 'hit', 'miss', 'click']);

  bus.emit('settings:changed', { volume: 25, muted: false });
  assert.equal(manager.master.gain.value, 0.25);
  bus.emit('settings:changed', { volume: 75, muted: true });
  assert.equal(manager.master.gain.value, 0);
  manager.dispose();
});

test('prozedurale Klänge laufen auf einem nachgebauten Kontext ohne Ausnahme', () => {
  const context = new FakeAudioContext();
  const destination = context.createGain();
  playGunshot(context, destination);
  playHit(context, destination);
  playMiss(context, destination);
  playClick(context, destination);
  const manager = new AudioManager({
    storage: memoryStorage(),
    target: new EventTarget(),
    busOn: () => () => {},
    contextFactory: () => FakeAudioContext,
  });
  manager.install();
  manager.unlock();
  assert.equal(manager.context.sources >= 1, true);
  manager.stopAmbience();
  manager.startAmbience();
  manager.stopAmbience();
  manager.dispose();
});
