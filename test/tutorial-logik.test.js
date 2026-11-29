import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTutorialLogik, SCHRITTE, T_ZUSTAND } from '../src/mission/tutorial-logik.js';

test('Tutorial durchläuft Briefing und alle Schritte in fester Reihenfolge', () => {
  let t = 1000;
  const verlauf = [];
  const m = createTutorialLogik({ onChange: (z) => verlauf.push(z.zustand), jetzt: () => t });
  assert.equal(m.zustand.zustand, T_ZUSTAND.INAKTIV);
  m.start();
  assert.equal(m.melde('bewegen'), false, 'Vor dem Briefing zählt nichts');
  assert.ok(m.briefingBestaetigen());
  for (const [i, s] of SCHRITTE.entries()) {
    assert.equal(m.zustand.schritt.id, s.id);
    assert.equal(m.zustand.erledigt, i);
    t += 2000;
    assert.ok(m.melde(s.id));
  }
  const z = m.zustand;
  assert.equal(z.zustand, T_ZUSTAND.ABGESCHLOSSEN);
  assert.equal(z.erledigt, SCHRITTE.length);
  assert.equal(z.dauerSekunden, SCHRITTE.length * 2);
  assert.equal(z.laeuft, false);
});

test('Aktionen anderer Schritte werden ignoriert, nicht vorgezogen', () => {
  const m = createTutorialLogik();
  m.start();
  m.briefingBestaetigen();
  assert.equal(m.melde('schiessen'), false);
  assert.equal(m.zustand.schritt.id, 'bewegen');
  m.melde('bewegen');
  assert.equal(m.melde('bewegen'), false);
  assert.equal(m.zustand.schritt.id, 'umschauen');
});

test('Abbrechen meldet nur ein laufendes Tutorial als Abbruch', () => {
  const m = createTutorialLogik();
  assert.equal(m.abbrechen(), false);
  m.start();
  assert.equal(m.abbrechen(), true);
  assert.equal(m.zustand.zustand, T_ZUSTAND.INAKTIV);
  m.start();
  m.briefingBestaetigen();
  for (const s of SCHRITTE) m.melde(s.id);
  assert.equal(m.abbrechen(), false, 'Abgeschlossenes Tutorial ist kein Abbruch');
});
