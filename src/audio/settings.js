import {
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
  loadSettings,
  saveSettings,
} from '../ui/settings.js';

// Alter Schlüssel: wird ausschliesslich für die einmalige Migration gelesen.
export const AUDIO_SETTINGS_KEY = 'alpenwacht.audio';

export const DEFAULT_AUDIO_SETTINGS = Object.freeze({
  masterVolume: DEFAULT_SETTINGS.volume / 100,
  muted: DEFAULT_SETTINGS.muted,
});

function resolveStorage(storage) {
  if (storage) return storage;
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    return null;
  }
  return null;
}

export function normalizeAudioSettings(value) {
  const volume = Number(value?.masterVolume);
  return {
    masterVolume: Number.isFinite(volume)
      ? Math.min(1, Math.max(0, volume))
      : DEFAULT_AUDIO_SETTINGS.masterVolume,
    muted: value?.muted === true,
  };
}

export function audioSettingsFromUi(settings) {
  return normalizeAudioSettings({
    masterVolume: Number(settings?.volume) / 100,
    muted: settings?.muted,
  });
}

function migrateLegacySettings(store) {
  try {
    if (store.getItem(SETTINGS_KEY)) return null;
    const raw = store.getItem(AUDIO_SETTINGS_KEY);
    if (!raw) return null;

    const legacy = normalizeAudioSettings(JSON.parse(raw));
    const migrated = saveSettings({
      ...DEFAULT_SETTINGS,
      volume: legacy.masterVolume * 100,
      muted: legacy.muted,
    }, store);
    store.removeItem?.(AUDIO_SETTINGS_KEY);
    return audioSettingsFromUi(migrated);
  } catch {
    return null;
  }
}

export function readAudioSettings(storage) {
  const store = resolveStorage(storage);
  if (!store) return { ...DEFAULT_AUDIO_SETTINGS };
  const migrated = migrateLegacySettings(store);
  if (migrated) return migrated;
  return audioSettingsFromUi(loadSettings(store));
}

export function writeAudioSettings(settings, storage) {
  const normalized = normalizeAudioSettings({
    ...DEFAULT_AUDIO_SETTINGS,
    ...settings,
  });
  const store = resolveStorage(storage);
  if (!store) return normalized;
  const saved = saveSettings({
    ...loadSettings(store),
    volume: normalized.masterVolume * 100,
    muted: normalized.muted,
  }, store);
  return audioSettingsFromUi(saved);
}
