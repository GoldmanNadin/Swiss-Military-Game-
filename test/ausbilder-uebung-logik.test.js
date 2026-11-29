import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { LAYOUT, scheibenId, standPosition } from '../src/assets/schiessstand-anlage.js';
import { ZONEN_RADIAL } from '../src/assets/zielscheibe.js';
import { clearTargets, registerTarget } from '../src/gameplay/targets.js';
import {
  fehlpunktNebenScheibe,
  loeseKiSchuss,
  zielpunktAufScheibe,
} from '../src/mission/ausbilder-schuss.js';
import {
  BESTEHEN,
  DURCHGAENGE,
  KI_ROLLE,
  REKRUTEN,
  SCHUSS_PRO_RUNDE,
  ZUSTAND,
  abschlussPayload,
  createAusbilderLogik,
} from '../src/mission/ausbilder-uebung-logik.js';

function mitRueckmeldung() {
  let api;
  api = createAusbilderLogik({
    onSchuss(wunsch) {
      const payload = { shotId: wunsch.shotId, shooterRole: KI_ROLLE, timestamp: 0 };
      if (wunsch.plan.ergebnis === 'treffer') {
        api.treffer({
          ...payload,
          targetId: wunsch.targetId,
          zone: wunsch.plan.zone,
          hitPoint: { x: 44.5, y: 1.5, z: 0 },
          distance: 25,
        });
      } else api.fehlschuss(payload);
    },
  });
  return api;
}

function bisBefehl(api) {
  api.start();
  assert.equal(api.briefingBestaetigen(), true);
  assert.equal(api.zustand.zustand, ZUSTAND.BEFEHL);
}

function eineRunde(api) {
  assert.equal(api.befehl('stellung').ok, true);
  assert.equal(api.stellungBezogen(), true);
  assert.equal(api.befehl('feuer_frei').ok, true);
  for (let i = 0; i < 20 && api.zustand.zustand === ZUSTAND.SCHIESSEN; i += 1) api.tick(0.5);
}

test('Rekruten schiessen auf die Scheiben des Schiessstands', () => {
  for (const rekrut of REKRUTEN) assert.equal(rekrut.scheibe, scheibenId(rekrut.stand));
  assert.deepEqual(REKRUTEN.map((rekrut) => rekrut.stand), [2, 3, 4]);
});

test('Ablauf über drei Durchgänge: Trefferquote steigt, Übung bestanden', () => {
  const api = mitRueckmeldung();
  bisBefehl(api);
  for (let runde = 0; runde < DURCHGAENGE; runde += 1) eineRunde(api);

  const z = api.zustand;
  assert.equal(z.zustand, ZUSTAND.AUSWERTUNG);
  assert.ok(z.ergebnis);
  for (const rekrut of z.ergebnis.rekruten) {
    assert.equal(rekrut.durchgaenge.length, DURCHGAENGE);
    const quoten = rekrut.durchgaenge.map((durchgang) => durchgang.quote);
    const punkte = rekrut.durchgaenge.map((durchgang) => durchgang.punkte);
    assert.ok(quoten[0] < quoten[1] && quoten[1] < quoten[2], `${rekrut.name} Quote ${quoten}`);
    assert.ok(punkte[0] < punkte[1] && punkte[1] < punkte[2], `${rekrut.name} Punkte ${punkte}`);
    assert.equal(rekrut.durchgaenge.at(-1).quote >= BESTEHEN.minQuote, true);
    assert.equal(rekrut.bestanden, true);
  }
  assert.equal(z.ergebnis.punkte, 162);
  assert.equal(z.ergebnis.treffer, 25);
  assert.equal(z.ergebnis.schuss, REKRUTEN.length * DURCHGAENGE * SCHUSS_PRO_RUNDE);
  assert.equal(z.ergebnis.bestanden, true);

  const payload = abschlussPayload(z.ergebnis);
  assert.equal(payload.missionId, 'ausbilder-uebung');
  assert.equal(payload.bestanden, true);
  assert.equal(payload.punkte, 162);
  assert.equal(payload.treffer, 25);
  assert.equal(typeof payload.maxPunkte, 'number');
  assert.equal(payload.ergebnis, z.ergebnis);
});

test('Befehle nur in der vorgesehenen Reihenfolge', () => {
  const api = createAusbilderLogik();
  assert.equal(api.befehl('stellung').grund, 'falscher_zustand');
  api.start();
  assert.equal(api.befehl('feuer_frei').grund, 'falscher_zustand');
  api.briefingBestaetigen();
  assert.equal(api.befehl('feuer_frei').grund, 'falscher_befehl');
  assert.equal(api.befehl('feuer_ein').grund, 'kein_feuer');
  assert.equal(api.befehl('stellung').ok, true);
  assert.equal(api.stellungBezogen(), true);
  assert.equal(api.zustand.erwartet, 'feuer_frei');
});

test('Feuer einstellen setzt offene Schüsse auf 0 und die Übung wird nicht bestanden', () => {
  const api = mitRueckmeldung();
  bisBefehl(api);
  for (let runde = 0; runde < DURCHGAENGE; runde += 1) {
    api.befehl('stellung');
    api.stellungBezogen();
    api.befehl('feuer_frei');
    assert.equal(api.befehl('feuer_ein').ok, true);
  }
  const z = api.zustand;
  assert.equal(z.zustand, ZUSTAND.AUSWERTUNG);
  assert.equal(z.ergebnis.punkte, 0);
  assert.equal(z.ergebnis.treffer, 0);
  assert.equal(z.ergebnis.bestanden, false);
  assert.equal(abschlussPayload(z.ergebnis).bestanden, false);
});

test('Doppelte shotId und fremde Schüsse zählen nicht, unbekannte Zone wie Scheibenrand', () => {
  const api = createAusbilderLogik();
  bisBefehl(api);
  api.befehl('stellung');
  api.stellungBezogen();
  assert.equal(
    api.treffer({ shotId: 'zu-frueh', shooterRole: KI_ROLLE, targetId: 'schiessstand-ziel-2', zone: 'Zentrum' }).grund,
    'kein_feuerbefehl',
  );
  api.befehl('feuer_frei');
  api.tick(0.5);
  const unbekannt = api.treffer({
    shotId: 'ki-0-rekrut-1-0',
    shooterRole: KI_ROLLE,
    targetId: 'schiessstand-ziel-2',
    zone: 'Ziel',
  });
  assert.equal(unbekannt.gewertet, true);
  assert.equal(api.zustand.rekruten[0].punkte, 2);
  assert.equal(
    api.treffer({ shotId: 'ki-0-rekrut-1-0', shooterRole: KI_ROLLE, targetId: 'schiessstand-ziel-2', zone: 'Zentrum' }).grund,
    'duplikat',
  );
  assert.equal(
    api.treffer({ shotId: 'schuss-spieler', shooterRole: 'Rekrut', targetId: 'schiessstand-ziel-2', zone: 'Zentrum' }).grund,
    'fremd',
  );
  assert.equal(api.zustand.rekruten[0].schuss, 1);
});

test('KI-Schuss trifft die geplante Zone der registrierten Scheibe', () => {
  clearTargets();
  const scene = new T.Scene();
  const root = new T.Group();
  const scheibe = new T.Group();
  scheibe.position.y = 1.5;
  const flaeche = new T.Mesh(
    new T.CircleGeometry(0.5, 48),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
  );
  scheibe.add(flaeche);
  root.add(scheibe);
  root.position.set(LAYOUT.scheibenX, 0, LAYOUT.bahnenZ[1]);
  root.rotation.y = -Math.PI / 2;
  scene.add(root);
  scene.updateMatrixWorld(true);
  const id = scheibenId(2);
  registerTarget(id, scheibe, ZONEN_RADIAL);
  const raycaster = new T.Raycaster();
  const auge = standPosition(2).clone().setY(1.5);

  try {
    for (const zone of ['Zentrum', 'Innenring', 'Aussenring', 'Scheibenrand']) {
      const resultat = loeseKiSchuss({
        scene,
        raycaster,
        auge,
        zielpunkt: zielpunktAufScheibe(scheibe, zone),
      });
      assert.equal(resultat.art, 'treffer', zone);
      assert.equal(resultat.targetId, id, zone);
      assert.equal(resultat.zone, zone, zone);
      assert.ok(resultat.hitPoint);
      assert.ok(resultat.distance > 20);
    }
    const daneben = loeseKiSchuss({
      scene,
      raycaster,
      auge,
      zielpunkt: fehlpunktNebenScheibe(scheibe),
    });
    assert.equal(daneben.art, 'fehlschuss');
  } finally {
    clearTargets();
  }
});
