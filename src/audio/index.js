import { AudioManager } from './audio-manager.js';

export function installAudio(options) {
  const manager = new AudioManager(options);
  manager.install();
  return manager;
}

export { AudioManager } from './audio-manager.js';
export {
  AUDIO_SETTINGS_KEY,
  DEFAULT_AUDIO_SETTINGS,
  readAudioSettings,
  writeAudioSettings,
} from './settings.js';

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  installAudio();
}
