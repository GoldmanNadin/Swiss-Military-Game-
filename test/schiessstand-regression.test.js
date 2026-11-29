import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import { captureShotEvents, createRange, crosshairError } from '../fixtures/schiessstand-range.js';

const DISTANCES = [10, 25, 50];
const MODES = [
  { firstPerson: true, label: 'Ego' },
  { firstPerson: false, label: 'Third' },
];

function assertSingleOutcome(shotEvents, shotId, expected) {
  const fired = shotEvents.filter((event) => event.type === 'shot:fired');
  const hits = shotEvents.filter((event) => event.type === 'hit:confirmed');
  const misses = shotEvents.filter((event) => event.type === 'shot:missed');
  assert.equal(fired.length, 1, `${shotId}: genau ein shot:fired, war ${fired.length}`);
  assert.equal(hits.length + misses.length, 1, `${shotId}: genau ein Ergebnis, Treffer ${hits.length}, Fehlschuss ${misses.length}`);
  assert.equal(hits.length === 1 && misses.length === 1, false);

  if (expected === 'hit') {
    assert.equal(hits.length, 1, `${shotId}: Treffer erwartet`);
    assert.equal(hits[0].zone, 'Zentrum', `${shotId}: Zone ${hits[0].zone}`);
    return hits[0];
  }

  assert.equal(misses.length, 1, `${shotId}: Fehlschuss erwartet`);
  return misses[0];
}

for (const distance of DISTANCES) {
  for (const mode of MODES) {
    test(`${distance} m ${mode.label}: zentrierter Schuss trifft das Zentrum`, () => {
      const range = createRange({ distance, firstPerson: mode.firstPerson });
      const bus = captureShotEvents();
      try {
        const aimError = range.aimError();
        assert.ok(aimError < 0.05, `Fadenkreuz liegt ${aimError.toFixed(3)} m neben der Scheibenmitte`);
        assert.equal(range.player.visible, !mode.firstPerson);
        assert.equal(range.controller.viewRifle.visible, mode.firstPerson);

        const shotId = range.fire();
        assert.ok(shotId, 'Schuss wurde von der Kadenzsperre verworfen');
        const hit = assertSingleOutcome(bus.forShot(shotId), shotId, 'hit');
        assert.ok(
          Math.abs(hit.distance - distance) < 0.5,
          `Distanz ${hit.distance.toFixed(2)} m, erwartet nahe ${distance} m`,
        );
      } finally {
        bus.stop();
        range.dispose();
      }
    });

    test(`${distance} m ${mode.label}: Hindernis vor der Scheibe blockiert den Treffer`, () => {
      const range = createRange({ distance, firstPerson: mode.firstPerson });
      const bus = captureShotEvents();
      try {
        range.addObstacle();
        const shotId = range.fire();
        assert.ok(shotId, 'Schuss wurde von der Kadenzsperre verworfen');
        assertSingleOutcome(bus.forShot(shotId), shotId, 'miss');
      } finally {
        bus.stop();
        range.dispose();
      }
    });
  }
}

for (const distance of DISTANCES) {
  test(`${distance} m Third ohne Neigung: Fadenkreuz bleibt nahe der Augenhöhe`, () => {
    const range = createRange({ distance, firstPerson: false, level: true });
    try {
      assert.equal(range.controller.pitch, 0);
      assert.equal(range.player.visible, true);
      assert.ok(range.player.getObjectByName('Sturmgewehr'), 'Die Figur trägt ein Gewehr');

      const origin = range.camera.getWorldPosition(new T.Vector3());
      const direction = new T.Vector3(0, 0, -1).applyQuaternion(range.camera.quaternion);
      const along = (-distance - origin.z) / direction.z;
      const heightAtTarget = origin.y + direction.y * along;
      const verticalError = Math.abs(heightAtTarget - 1.65);
      assert.ok(
        verticalError < 0.25,
        `Strahl liegt ${verticalError.toFixed(2)} m neben der Augenhöhe (alte Kamera: 0,70 m)`,
      );
    } finally {
      range.dispose();
    }
  });
}

test('Third-Person-Anschlag zeigt die Figur und richtet den Lauf nach dem Blick', () => {
  const range = createRange({ distance: 25, firstPerson: false, level: true });
  try {
    for (let step = 0; step < 8; step += 1) range.controller.update(1);
    const haltungen = range.player.userData.visual.userData.haltungen;
    assert.equal(haltungen.anschlag.visible, true, 'Gewehr im Anschlag, auch ohne Zieltaste');
    range.controller.aiming = true;
    for (let step = 0; step < 24; step += 1) range.controller.update(1);
    assert.equal(haltungen.anschlag.visible, true);
    assert.equal(haltungen.stehen.visible, false);
    assert.equal(range.player.visible, true);

    const rifle = haltungen.anschlag.getObjectByName('Sturmgewehr');
    rifle.updateWorldMatrix(true, true);
    const barrel = new T.Vector3(0, 0, -1).applyQuaternion(rifle.getWorldQuaternion(new T.Quaternion()));
    const view = new T.Vector3(0, 0, -1).applyQuaternion(range.camera.quaternion);
    assert.ok(barrel.dot(view) > 0.98, `Lauf weicht vom Blick ab (${barrel.dot(view).toFixed(3)})`);
  } finally {
    range.dispose();
  }
});

test('Ego-Anschlag legt Diopter und Korn auf die Sichtachse', () => {
  const range = createRange({ distance: 25, firstPerson: true, level: true });
  try {
    assert.equal(range.player.visible, false);
    assert.equal(range.controller.viewRifle.name, 'Sturmgewehr');
    assert.equal(range.controller.viewRifle.visible, true);
    range.controller.aiming = true;
    for (let step = 0; step < 24; step += 1) range.controller.update(1);
    range.camera.updateMatrixWorld(true);

    for (const name of ['diopter', 'korn']) {
      const point = range.controller.viewRifle.localToWorld(
        range.controller.viewRifle.userData.anker[name].clone(),
      );
      const error = crosshairError(range.camera, point);
      assert.ok(error < 0.02, `${name} liegt ${error.toFixed(3)} m neben der Sichtachse`);
    }
  } finally {
    range.dispose();
  }
});
