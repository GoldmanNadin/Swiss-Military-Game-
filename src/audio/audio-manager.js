import { on } from '../core/events.js';
import {
  antriebPegel,
  klangFuerTreffer,
  schrittTakt,
  typAusModus,
} from './betrieb.js';
import {
  audioSettingsFromUi,
  readAudioSettings,
  writeAudioSettings,
} from './settings.js';
import { createAntrieb, createWind, proceduralSounds } from './sounds.js';

const UNLOCK_EVENTS = ['pointerdown', 'keydown', 'click'];

function defaultContextFactory() {
  return globalThis.AudioContext || globalThis.webkitAudioContext || null;
}

export class AudioManager {
  constructor({
    contextFactory = defaultContextFactory,
    storage,
    target = globalThis,
    busOn = on,
    sounds = proceduralSounds,
    antriebFactory = createAntrieb,
  } = {}) {
    this.contextFactory = contextFactory;
    this.storage = storage;
    this.target = target;
    this.busOn = busOn;
    this.sounds = sounds;
    this.antriebFactory = antriebFactory;
    this.settings = readAudioSettings(storage);
    this.context = null;
    this.master = null;
    this.wind = null;
    this.motor = null;
    this.rotor = null;
    this.pegel = antriebPegel();
    this.schrittRest = 0;
    this.unlocked = false;
    this.installed = false;
    this.cleanups = [];
    this.unlockHandler = () => {
      this.unlock();
    };
  }

  install() {
    if (this.installed) return () => this.dispose();
    this.installed = true;
    for (const type of UNLOCK_EVENTS) {
      this.target.addEventListener?.(type, this.unlockHandler);
    }
    this.cleanups.push(() => {
      for (const type of UNLOCK_EVENTS) {
        this.target.removeEventListener?.(type, this.unlockHandler);
      }
    });
    this.listen('shot:fired', 'gunshot');
    this.listen('shot:missed', 'miss');
    this.listen('ui:click', 'click');
    this.busOn('hit:confirmed', (payload) => {
      this.play(klangFuerTreffer(payload?.targetId));
    });
    this.busOn('vehicle:entered', (payload) => {
      this.play('einstieg');
      this.uebernehmeAntrieb({ typ: payload?.typ, tempo: 0, hoehe: 0, pausiert: false });
    });
    this.busOn('vehicle:exited', () => {
      this.play('ausstieg');
      this.uebernehmeAntrieb({ typ: null, pausiert: false });
    });
    this.busOn('bewegung', (payload) => {
      const tempo = payload?.pausiert ? 0 : payload?.tempo;
      const modus = payload?.pausiert ? null : payload?.modus;
      const schritt = schrittTakt(this.schrittRest, payload?.dt, tempo, modus);
      this.schrittRest = schritt.rest;
      if (schritt.faellig) this.play('schritt');
      this.uebernehmeAntrieb({
        typ: typAusModus(modus),
        tempo,
        hoehe: payload?.hoehe,
        pausiert: payload?.pausiert,
      });
    });
    const unsubscribeSettings = this.busOn('settings:changed', (settings) => {
      this.settings = audioSettingsFromUi(settings);
      this.applySettings();
    });
    if (typeof unsubscribeSettings === 'function') this.cleanups.push(unsubscribeSettings);
    return () => this.dispose();
  }

  listen(eventName, soundName) {
    const unsubscribe = this.busOn(eventName, () => {
      this.play(soundName);
    });
    if (typeof unsubscribe === 'function') this.cleanups.push(unsubscribe);
  }

  unlock() {
    if (this.unlocked) return this.context;
    this.unlocked = true;
    for (const type of UNLOCK_EVENTS) {
      this.target.removeEventListener?.(type, this.unlockHandler);
    }
    try {
      const Context = this.contextFactory();
      if (!Context) return null;
      this.context = new Context();
      this.master = this.context.createGain();
      this.master.connect(this.context.destination);
      this.applySettings();
      const pending = this.context.resume?.();
      pending?.catch?.(() => {});
      this.wind = createWind(this.context, this.master);
      this.wind.start();
      this.motor = this.antriebFactory(this.context, this.master, { frequenz: 70 });
      this.rotor = this.antriebFactory(this.context, this.master, { frequenz: 42 });
      this.applyAntrieb();
    } catch {
      this.context = null;
      this.master = null;
      this.wind = null;
      this.motor = null;
      this.rotor = null;
    }
    return this.context;
  }

  uebernehmeAntrieb(zustand) {
    this.pegel = antriebPegel(zustand);
    this.applyAntrieb();
  }

  applyAntrieb() {
    this.motor?.setPegel(this.pegel.motor, this.pegel.motorRate);
    this.rotor?.setPegel(this.pegel.rotor, this.pegel.rotorRate);
  }

  play(name) {
    if (!this.context || !this.master) return false;
    const playSound = this.sounds[name];
    if (!playSound) return false;
    playSound(this.context, this.master);
    return true;
  }

  startAmbience() {
    this.wind?.start();
  }

  stopAmbience() {
    this.wind?.stop();
  }

  setMasterVolume(masterVolume) {
    this.settings = writeAudioSettings({ ...this.settings, masterVolume }, this.storage);
    this.applySettings();
    return this.settings;
  }

  setMuted(muted) {
    this.settings = writeAudioSettings({ ...this.settings, muted }, this.storage);
    this.applySettings();
    return this.settings;
  }

  applySettings() {
    if (!this.master) return;
    this.master.gain.value = this.settings.muted ? 0 : this.settings.masterVolume;
  }

  dispose() {
    this.stopAmbience();
    this.motor?.stop();
    this.rotor?.stop();
    while (this.cleanups.length > 0) this.cleanups.pop()();
    this.installed = false;
    try { this.context?.close?.(); } catch { /* Schliessen ist optional. */ }
  }
}
