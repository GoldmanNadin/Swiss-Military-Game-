import { emit, on } from '../core/events.js';

const openOverlays = new Set();

export function openUiOverlay(id) {
  openOverlays.add(id);
  emit('ui:overlay-open', { id });
}

export function closeUiOverlay(id) {
  if (!openOverlays.delete(id)) return;
  emit('ui:overlay-close', { id });
}

export function hasOpenUiOverlay() {
  return openOverlays.size > 0;
}

export function isUiOverlayOpen(id) {
  return openOverlays.has(id);
}

export function installOverlayPointerLockGuard(documentRef = globalThis.document) {
  const stopListening = on('ui:overlay-open', () => {
    if (documentRef?.pointerLockElement) documentRef.exitPointerLock();
  });

  return () => {
    stopListening();
    openOverlays.clear();
  };
}
