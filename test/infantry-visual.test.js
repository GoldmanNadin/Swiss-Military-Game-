import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import { createInfantryVisual } from '../src/gameplay/infantry-visual.js';

test('Anschlag blickt nach vorn und hält das Gewehr rechts', () => {
  const visual = createInfantryVisual(0);
  const anschlag = visual.userData.haltungen.anschlag;
  assert.equal(visual.userData.haltungen.stehen.visible, true);
  assert.equal(anschlag.visible, false);
  anschlag.visible = true;
  visual.updateWorldMatrix(true, true);
  const rifle = anschlag.getObjectByName('Sturmgewehr');
  const muzzle = rifle.localToWorld(rifle.userData.anker.muendung.clone());
  const barrel = new T.Vector3(0, 0, -1).applyQuaternion(rifle.getWorldQuaternion(new T.Quaternion()));

  assert.ok(muzzle.x > 0.05, `Mündung liegt bei x ${muzzle.x.toFixed(3)}, erwartet rechts`);
  assert.ok(muzzle.z < -0.4, `Mündung liegt bei z ${muzzle.z.toFixed(3)}, erwartet vor der Figur`);
  assert.ok(barrel.z < -0.9, `Lauf zeigt nach ${barrel.z.toFixed(3)}, erwartet nach vorn`);
});
