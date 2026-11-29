export const SETTINGS_KEY = 'alpenwacht:einstellungen';

export const DEFAULT_SETTINGS = Object.freeze({
  mouseSensitivity: 1,
  invertY: false,
  volume: 80,
  muted: false,
  graphicsQuality: 'mittel',
});

const QUALITY_LEVELS = new Set(['niedrig', 'mittel', 'hoch']);

export function normaliseSettings(value = {}) {
  const sensitivity = Number(value.mouseSensitivity);
  const volume = Number(value.volume);
  return {
    mouseSensitivity: Number.isFinite(sensitivity)
      ? Math.min(2, Math.max(0.25, sensitivity))
      : DEFAULT_SETTINGS.mouseSensitivity,
    invertY: value.invertY === true,
    volume: Number.isFinite(volume)
      ? Math.min(100, Math.max(0, Math.round(volume)))
      : DEFAULT_SETTINGS.volume,
    muted: value.muted === true,
    graphicsQuality: QUALITY_LEVELS.has(value.graphicsQuality)
      ? value.graphicsQuality
      : DEFAULT_SETTINGS.graphicsQuality,
  };
}

export function loadSettings(storage = globalThis.localStorage) {
  try {
    const stored = storage?.getItem(SETTINGS_KEY);
    return stored ? normaliseSettings(JSON.parse(stored)) : { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings, storage = globalThis.localStorage) {
  const normalised = normaliseSettings(settings);
  try {
    storage?.setItem(SETTINGS_KEY, JSON.stringify(normalised));
  } catch {
    // Das Spiel bleibt bedienbar, auch wenn der Browser Speicher blockiert.
  }
  return normalised;
}
