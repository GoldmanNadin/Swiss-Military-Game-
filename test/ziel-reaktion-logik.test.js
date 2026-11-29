import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import { createKlappziel } from '../src/assets/klappziel.js';
import { createSoldatFigur } from '../src/assets/figur.js';
import { clearTargets, registerTarget, resolveTargetHit } from '../src/gameplay/targets.js';
import {
  KATEGORIE,
  REAKTION,
  createReaktionsliste,
  profil,
  sichtbarePose,
} from '../src/mission/ziel-reaktion-logik.js';

const ZIELE = [
  { id: 'training-klappziel-1', kategorie: KATEGORIE.TRAINING },
  { id: 'kaserne-rekrut-1', kategorie: KATEGORIE.VERBUENDETER },
  { id: 'pass-gegner-1', kategorie: KATEGORIE.GEGNER },
];

function liste() {
  return createReaktionsliste(ZIELE);
}

test('Training, Verbündeter und Gegner sind unterscheidbar', () => {
  const training = profil(KATEGORIE.TRAINING);
  const verbündet = profil(KATEGORIE.VERBUENDETER);
  const gegner = profil(KATEGORIE.GEGNER);

  assert.equal(training.darstellung, 'klappziel');
  assert.equal(training.markierung, 'scheibe');
  assert.equal(training.bewegung, 'starr');
  assert.equal(verbündet.darstellung, 'figur');
  assert.equal(verbündet.markierung, 'armband');
  assert.equal(verbündet.bewegung, 'ruhe');
  assert.equal(gegner.darstellung, 'figur');
  assert.equal(gegner.markierung, 'keine');
  assert.equal(gegner.bewegung, 'patrouille');

  assert.notEqual(training.markierung, verbündet.markierung);
  assert.notEqual(verbündet.markierung, gegner.markierung);
  assert.notEqual(training.darstellung, gegner.darstellung);

  const freund = createSoldatFigur({ ausruestung: 'gewehr', abzeichen: true });
  const feind = createSoldatFigur({ ausruestung: 'gewehr', tarn: 0x4e463c, tarnDunkel: 0x322e2a });
  const klapp = createKlappziel({ id: 'training-klappziel-1' });
  assert.ok(freund.getObjectByName('Abzeichen'), 'Verbündeter trägt ein Armband');
  assert.equal(feind.getObjectByName('Abzeichen'), undefined);
  assert.equal(klapp.root.getObjectByName('Scheibe')?.isObject3D, true);
  assert.notEqual(freund.getObjectByName('Abzeichen').material.color.getHex(), 0x4e463c);
});

test('Trefferreaktion: Klappziel fällt, Verbündeter geht in Deckung, Gegner ist getroffen', () => {
  const api = liste();
  const klapp = api.treffer({ shotId: 's-training', targetId: 'training-klappziel-1' });
  const freund = api.treffer({ shotId: 's-freund', targetId: 'kaserne-rekrut-1' });
  const feind = api.treffer({ shotId: 's-feind', targetId: 'pass-gegner-1' });

  assert.equal(klapp.zustand, REAKTION.GEFALLEN);
  assert.equal(klapp.meldung, 'Klappziel gefallen.');
  assert.equal(freund.zustand, REAKTION.DECKUNG);
  assert.match(freund.meldung, /Eigenes Feuer/);
  assert.equal(feind.zustand, REAKTION.GETROFFEN);
  assert.match(feind.meldung, /Gegner getroffen/);

  assert.ok(klapp.pose.klappe > 1);
  assert.equal(klapp.pose.neigung, 0);
  assert.ok(freund.pose.neigung > 0.5);
  assert.equal(freund.pose.klappe, 0);
  assert.equal(feind.pose.neigung, freund.pose.neigung);
  assert.notEqual(freund.pose.lampe, feind.pose.lampe);
  assert.notEqual(sichtbarePose(REAKTION.BEREIT).lampe, freund.pose.lampe);

  assert.equal(api.treffer({ shotId: 's-training', targetId: 'training-klappziel-1' }).grund, 'duplikat');
  assert.equal(api.zustand('training-klappziel-1'), REAKTION.GEFALLEN);
  const erneut = api.treffer({ shotId: 's-feind-2', targetId: 'pass-gegner-1' });
  assert.equal(erneut.grund, 'bereits');
  assert.equal(api.zustand('pass-gegner-1'), REAKTION.GETROFFEN);
});

test('Fehlschuss und fremdes Ziel ändern die Reaktion nicht', () => {
  const api = liste();
  assert.equal(api.fehlschuss({ shotId: 'daneben', targetId: 'kaserne-rekrut-1' }).grund, 'fehlschuss');
  assert.equal(api.zustand('kaserne-rekrut-1'), REAKTION.BEREIT);
  assert.equal(api.treffer({ shotId: 'fremd', targetId: 'schiessstand-ziel-3' }).grund, 'fremd');
  assert.equal(api.zustand('training-klappziel-1'), REAKTION.BEREIT);
  const danach = api.treffer({ shotId: 'daneben', targetId: 'kaserne-rekrut-1' });
  assert.equal(danach.ok, true);
  assert.equal(danach.zustand, REAKTION.DECKUNG);
});

test('Raycast unterscheidet Scheibe, Verbündeten und Gegner und die Pose folgt dem Treffer', () => {
  clearTargets();
  const scene = new T.Scene();
  const klapp = createKlappziel({ id: 'training-klappziel-1' });
  klapp.root.position.set(6, 0, 0);
  scene.add(klapp.root);

  const freund = createSoldatFigur({ ausruestung: 'gewehr', abzeichen: true });
  freund.position.set(-14, 0, 4);
  freund.rotation.y = Math.PI / 2;
  scene.add(freund);

  const feind = createSoldatFigur({ ausruestung: 'gewehr', tarn: 0x4e463c, tarnDunkel: 0x322e2a });
  feind.position.set(3, 0, 0);
  scene.add(feind);
  scene.updateMatrixWorld(true);

  registerTarget(klapp.id, klapp.trefferObjekt, [{ name: 'Scheibe', minRadius: 0, maxRadius: 1 }]);
  registerTarget('kaserne-rekrut-1', freund, [{ name: 'Ziel', minRadius: 0, maxRadius: 2 }]);
  registerTarget('pass-gegner-1', feind, [{ name: 'Ziel', minRadius: 0, maxRadius: 2 }]);

  const ray = new T.Raycaster();
  function trefferVon(ursprung, richtung) {
    ray.set(ursprung, richtung);
    const hit = ray.intersectObjects(scene.children, true)[0];
    assert.ok(hit, `kein Treffer von ${ursprung.x},${ursprung.z}`);
    return resolveTargetHit(hit);
  }

  try {
    const scheibe = trefferVon(new T.Vector3(6, 1.42, 2), new T.Vector3(0, 0, -1));
    const verbündet = trefferVon(new T.Vector3(-12, 1.24, 4), new T.Vector3(-1, 0, 0));
    const gegner = trefferVon(new T.Vector3(3, 1.24, 2), new T.Vector3(0, 0, -1));
    assert.equal(scheibe.targetId, 'training-klappziel-1');
    assert.equal(scheibe.zone, 'Scheibe');
    assert.equal(verbündet.targetId, 'kaserne-rekrut-1');
    assert.equal(gegner.targetId, 'pass-gegner-1');
    assert.notEqual(scheibe.targetId, verbündet.targetId);
    assert.notEqual(verbündet.targetId, gegner.targetId);

    const api = liste();
    klapp.setKlappe(api.treffer({ shotId: 'a', targetId: scheibe.targetId }).pose.klappe);
    freund.rotation.x = api.treffer({ shotId: 'b', targetId: verbündet.targetId }).pose.neigung;
    feind.rotation.x = api.treffer({ shotId: 'c', targetId: gegner.targetId }).pose.neigung;
    klapp.update(1);
    assert.ok(klapp.klappe > 1, 'die Scheibe kippt nach vorn');
    assert.ok(freund.rotation.x > 0.5, 'der Verbündete geht in Deckung');
    assert.ok(feind.rotation.x > 0.5, 'der Gegner zeigt getroffen');
    assert.equal(api.zustand(scheibe.targetId), REAKTION.GEFALLEN);
    assert.equal(api.zustand(verbündet.targetId), REAKTION.DECKUNG);
    assert.equal(api.zustand(gegner.targetId), REAKTION.GETROFFEN);
  } finally {
    clearTargets();
  }
});
