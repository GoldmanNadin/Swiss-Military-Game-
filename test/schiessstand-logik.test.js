import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createSchiessstandLogik,
  ZUSTAND,
  EINWEISUNG,
  PHASEN,
  MAX_PUNKTE,
} from '../src/mission/schiessstand-logik.js';

const SCHEIBE = 'schiessstand-ziel-3';
let nextShot = 1;
const hit = (zone, targetId = SCHEIBE, extra = {}) => ({
  shotId: `t-${nextShot++}`,
  targetId,
  shooterRole: 'Rekrut',
  zone,
  hitPoint: { x: 45, y: 1.5, z: -12 },
  distance: 25,
  timestamp: 0,
  ...extra,
});
const miss = (extra = {}) => ({ shotId: `t-${nextShot++}`, shooterRole: 'Rekrut', timestamp: 0, ...extra });

function bisFeuerFrei() {
  const m = createSchiessstandLogik({ eigeneScheibe: SCHEIBE });
  m.einweisungStarten();
  for (let i = 0; i < EINWEISUNG.length; i++) m.einweisungWeiter();
  assert.equal(m.zustand.zustand, ZUSTAND.BEREITSCHAFT);
  assert.ok(m.bereitMelden({ rolle: 'Rekrut', amStand: true }).ok);
  return m;
}

test('Ablauf: Einweisung → Phase 1 → Phase 2 → Auswertung bestanden', () => {
  const m = bisFeuerFrei();
  assert.equal(m.zustand.phase.id, 'praezision');
  for (let i = 0; i < 5; i++) m.treffer(hit('Zentrum'));
  assert.equal(m.zustand.zustand, ZUSTAND.BEREITSCHAFT);
  assert.equal(m.zustand.phaseIndex, 1);
  assert.ok(m.bereitMelden({ rolle: 'Rekrut', amStand: true }).ok);
  assert.equal(m.zustand.restzeit, PHASEN[1].zeitlimit);
  for (let i = 0; i < 5; i++) m.treffer(hit('Innenring'));
  const z = m.zustand;
  assert.equal(z.zustand, ZUSTAND.AUSWERTUNG);
  assert.equal(z.ergebnis.punkte, 5 * 10 + 5 * 8);
  assert.equal(z.ergebnis.maxPunkte, MAX_PUNKTE);
  assert.equal(z.ergebnis.treffer, 10);
  assert.equal(z.ergebnis.bestanden, true);
});

test('Doppelte shotId wird nur einmal gezählt', () => {
  const m = bisFeuerFrei();
  const h = hit('Zentrum');
  assert.equal(m.treffer(h).gewertet, true);
  assert.equal(m.treffer(h).grund, 'duplikat');
  assert.equal(m.fehlschuss({ ...h }).grund, 'duplikat');
  assert.equal(m.zustand.schuesseInPhase, 1);
});

test('Ohne Feuerbefehl, falsche Rolle oder ausserhalb des Stands wird nicht gewertet', () => {
  const m = createSchiessstandLogik({ eigeneScheibe: SCHEIBE });
  assert.equal(m.treffer(hit('Zentrum')).grund, 'kein_feuerbefehl');
  const f = bisFeuerFrei();
  assert.equal(f.treffer(hit('Zentrum', SCHEIBE, { shooterRole: 'Ausbilder' })).grund, 'falsche_rolle');
  assert.equal(f.treffer(hit('Zentrum'), { amStand: false }).grund, 'nicht_am_stand');
  assert.equal(f.zustand.schuesseInPhase, 0);
  assert.equal(f.bereitMelden({ rolle: 'Rekrut', amStand: true }).ok, false);
});

test('Fremde Scheibe und Fehlschuss zählen als Schuss mit 0 Punkten', () => {
  const m = bisFeuerFrei();
  m.treffer(hit('Zentrum', 'schiessstand-ziel-2'));
  m.fehlschuss(miss());
  const z = m.zustand;
  assert.equal(z.schuesseInPhase, 2);
  assert.equal(z.zwischenstand.punkte, 0);
  assert.equal(z.zwischenstand.fremd, 1);
  assert.equal(z.zwischenstand.fehl, 1);
});

test('Zeitlimit Phase 2: offene Schüsse zählen 0, Auswertung nicht bestanden', () => {
  const m = bisFeuerFrei();
  for (let i = 0; i < 5; i++) m.treffer(hit('Aussenring'));
  m.bereitMelden({ rolle: 'Rekrut', amStand: true });
  m.treffer(hit('Aussenring'));
  m.tick(10);
  assert.equal(m.zustand.zustand, ZUSTAND.SCHIESSEN);
  m.tick(10.5);
  const z = m.zustand;
  assert.equal(z.zustand, ZUSTAND.AUSWERTUNG);
  assert.equal(z.ergebnis.schuss, 10);
  assert.equal(z.ergebnis.nichtGeschossen, 4);
  assert.equal(z.ergebnis.punkte, 30);
  assert.equal(z.ergebnis.bestanden, false);
});

test('Wiederholen und Reset setzen Wertung zurück', () => {
  const m = bisFeuerFrei();
  for (let i = 0; i < 5; i++) m.fehlschuss(miss());
  m.bereitMelden({ rolle: 'Rekrut', amStand: true });
  for (let i = 0; i < 5; i++) m.fehlschuss(miss());
  assert.equal(m.zustand.zustand, ZUSTAND.AUSWERTUNG);
  assert.equal(m.zustand.ergebnis.bestanden, false);
  assert.ok(m.wiederholen());
  assert.equal(m.zustand.zustand, ZUSTAND.BEREITSCHAFT);
  assert.equal(m.zustand.schuesse.length, 0);
  m.reset();
  assert.equal(m.zustand.zustand, ZUSTAND.BEREIT);
});

test('Unbekannte Zone (z. B. «Ziel») wird als Scheibenrand gewertet', () => {
  const m = bisFeuerFrei();
  const r = m.treffer(hit('Ziel'));
  assert.equal(r.schuss.zone, 'Scheibenrand');
  assert.equal(r.schuss.punkte, 2);
});
