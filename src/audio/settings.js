/**
 * Einziger Lese-/Schreibort für Audio-Einstellungen.
 * Zum Anschluss an #7 nur diesen Adapter ändern.
 */
export const AUDIO_SETTINGS_KEY = 'alpenwacht.audio';

export const DEFAULT_AUDIO_SETTINGS = Object.freeze({
  masterVolume: 0.8,
  muted: false,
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

export function readAudioSettings(storage) {
  const store = resolveStorage(storage);
  if (!store) return { ...DEFAULT_AUDIO_SETTINGS };
  try {
    const raw = store.getItem(AUDIO_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };
    return normalizeAudioSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function writeAudioSettings(settings, storage) {
  const normalized = normalizeAudioSettings({
    ...DEFAULT_AUDIO_SETTINGS,
    ...settings,
  });
  const store = resolveStorage(storage);
  if (!store) return normalized;
  try {
    store.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(normalized));
  } catch {
    /* Speicher kann in privaten Fenstern fehlen. */
  }
  return normalized;
}
