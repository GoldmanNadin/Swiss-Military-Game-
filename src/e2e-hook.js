import { emit, on } from './core/events.js';

// Nur mit ?e2e=1. Im normalen Spiel und auf GitHub Pages ohne diesen
// Parameter bleibt window.__alpenwacht undefiniert.
function e2eAngefordert() {
  try {
    return new URLSearchParams(window.location.search).get('e2e') === '1';
  } catch {
    return false;
  }
}

export function installE2EHook(getPosition) {
  if (typeof window === 'undefined' || !e2eAngefordert()) return;
  window.__alpenwacht = {
    on,
    emit,
    position() {
      const point = getPosition();
      return { x: point.x, y: point.y, z: point.z };
    },
  };
}
