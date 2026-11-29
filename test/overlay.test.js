import test from 'node:test';
import assert from 'node:assert/strict';
import {
  closeUiOverlay,
  hasOpenUiOverlay,
  installOverlayPointerLockGuard,
  isUiOverlayOpen,
  openUiOverlay,
} from '../src/ui/overlay.js';

test('sichtbares UI löst Pointer Lock zentral und sperrt nicht automatisch neu', () => {
  let exits = 0;
  const documentRef = {
    pointerLockElement: { id: 'canvas' },
    exitPointerLock() {
      exits += 1;
      this.pointerLockElement = null;
    },
  };
  const dispose = installOverlayPointerLockGuard(documentRef);

  openUiOverlay('test-dialog');
  assert.equal(exits, 1);
  assert.equal(documentRef.pointerLockElement, null);
  assert.equal(hasOpenUiOverlay(), true);

  closeUiOverlay('test-dialog');
  assert.equal(hasOpenUiOverlay(), false);
  assert.equal(exits, 1, 'Schliessen darf Pointer Lock nicht automatisch neu anfordern');

  dispose();
});

test('mehrere sichtbare UI-Elemente werden getrennt verfolgt', () => {
  const dispose = installOverlayPointerLockGuard({ pointerLockElement: null });
  openUiOverlay('menue');
  openUiOverlay('briefing');
  closeUiOverlay('menue');
  assert.equal(hasOpenUiOverlay(), true);
  assert.equal(isUiOverlayOpen('briefing'), true);
  assert.equal(isUiOverlayOpen('menue'), false);
  closeUiOverlay('briefing');
  assert.equal(hasOpenUiOverlay(), false);
  dispose();
});
