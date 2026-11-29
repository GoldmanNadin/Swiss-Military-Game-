// Alpenwacht – Missionslogik «Grundausbildung am Schiessstand» (Issue #2, Schnittstelle #1).
// Reine Zustandsmaschine ohne Three.js und DOM. Sie verarbeitet nur bestätigte
// Ergebnisse (hit:confirmed / shot:missed) und berechnet Punkte selbst.

export const ZUSTAND = Object.freeze({
  BEREIT: 'bereit',
  EINWEISUNG: 'einweisung',
  BEREITSCHAFT: 'bereitschaft',
  SCHIESSEN: 'schiessen',
  AUSWERTUNG: 'auswertung',
});

export const ZONEN = Object.freeze({
  Zentrum: { label: 'Zentrum', punkte: 10 },
  Innenring: { label: 'Innenring', punkte: 8 },
  Aussenring: { label: 'Aussenring', punkte: 5 },
  Scheibenrand: { label: 'Scheibenrand', punkte: 2 },
});

export const PHASEN = Object.freeze([
  {
    id: 'praezision',
    titel: 'Phase 1 · Präzision',
    schuss: 5,
    zeitlimit: null,
    befehl: '5 Schuss auf deine Scheibe, ohne Zeitlimit. Ruhig zielen.',
  },
  {
    id: 'serie',
    titel: 'Phase 2 · Serie',
    schuss: 5,
    zeitlimit: 20,
    befehl: '5 Schuss in 20 Sekunden. Nicht abgegebene Schüsse zählen 0 Punkte.',
  },
]);

export const BESTEHEN = Object.freeze({ minPunkte: 60, minTreffer: 7 });

export const MAX_PUNKTE = PHASEN.reduce((s, p) => s + p.schuss, 0) * ZONEN.Zentrum.punkte;

export const EINWEISUNG = Object.freeze([
  {
    titel: 'Auftrag',
    text:
      'Grundausbildung am Schiessstand. Du schiesst von Stand 3 auf deine Scheibe Nr. 3 in 25 m Distanz. ' +
      'Zwei Phasen: zuerst 5 Schuss Präzision ohne Zeitlimit, danach 5 Schuss Serie in 20 Sekunden.',
  },
  {
    titel: 'Sicherheit',
    text:
      'Geschossen wird nur nach dem Befehl «Feuer frei» und nur vom eigenen Stand aus. ' +
      'Die Waffe zeigt immer Richtung Kugelfang. Rote Fahne oben heisst Schiessbetrieb: Niemand betritt die Bahn.',
  },
  {
    titel: 'Wertung',
    text:
      `Zentrum ${ZONEN.Zentrum.punkte}, Innenring ${ZONEN.Innenring.punkte}, Aussenring ${ZONEN.Aussenring.punkte}, ` +
      `Scheibenrand ${ZONEN.Scheibenrand.punkte} Punkte. Schüsse auf eine fremde Scheibe zählen 0. ` +
      `Bestanden mit mindestens ${BESTEHEN.minPunkte} von ${MAX_PUNKTE} Punkten und mindestens ${BESTEHEN.minTreffer} Treffern.`,
  },
]);

export const SCHUETZENROLLE = 'Rekrut';

export function punkteFuerZone(zone) {
  return ZONEN[zone]?.punkte ?? 0;
}

export function berechneErgebnis(schuesse) {
  const proZone = Object.fromEntries(Object.keys(ZONEN).map((z) => [z, 0]));
  let punkte = 0;
  let treffer = 0;
  let fremd = 0;
  let fehl = 0;
  let nichtGeschossen = 0;
  for (const s of schuesse) {
    punkte += s.punkte;
    if (s.ergebnis === 'treffer') {
      treffer++;
      if (s.zone in proZone) proZone[s.zone]++;
    } else if (s.ergebnis === 'fremdscheibe') fremd++;
    else if (s.ergebnis === 'fehlschuss') fehl++;
    else if (s.ergebnis === 'nicht_geschossen') nichtGeschossen++;
  }
  return {
    punkte,
    maxPunkte: MAX_PUNKTE,
    treffer,
    schuss: schuesse.length,
    fremd,
    fehl,
    nichtGeschossen,
    proZone,
    bestanden: punkte >= BESTEHEN.minPunkte && treffer >= BESTEHEN.minTreffer,
  };
}

/**
 * @param {object} optionen
 * @param {string} optionen.eigeneScheibe targetId der Scheibe, auf die der Rekrut schiesst
 * @param {(zustand: object) => void} [optionen.onChange]
 */
export function createSchiessstandLogik({ eigeneScheibe, onChange = () => {} }) {
  let zustand;
  let phaseIndex;
  let einweisungSeite;
  let restzeit;
  let schuesse;
  let ergebnis;
  const bekannteShotIds = new Set();

  function snapshot() {
    const phase = PHASEN[phaseIndex] ?? null;
    const schuesseInPhase = schuesse.filter((s) => s.phase === phaseIndex).length;
    return {
      zustand,
      phaseIndex,
      phase,
      einweisungSeite,
      einweisung: zustand === ZUSTAND.EINWEISUNG ? EINWEISUNG[einweisungSeite] : null,
      restzeit,
      schuesseInPhase,
      verbleibend: phase ? phase.schuss - schuesseInPhase : 0,
      schuesse: schuesse.slice(),
      zwischenstand: berechneErgebnis(schuesse),
      ergebnis,
      eigeneScheibe,
      feuerFrei: zustand === ZUSTAND.SCHIESSEN,
    };
  }

  function geaendert() {
    onChange(snapshot());
  }

  function reset() {
    zustand = ZUSTAND.BEREIT;
    phaseIndex = 0;
    einweisungSeite = 0;
    restzeit = null;
    schuesse = [];
    ergebnis = null;
    bekannteShotIds.clear();
    geaendert();
  }

  function einweisungStarten() {
    if (zustand !== ZUSTAND.BEREIT) return false;
    zustand = ZUSTAND.EINWEISUNG;
    einweisungSeite = 0;
    geaendert();
    return true;
  }

  function einweisungWeiter() {
    if (zustand !== ZUSTAND.EINWEISUNG) return false;
    if (einweisungSeite < EINWEISUNG.length - 1) einweisungSeite++;
    else {
      zustand = ZUSTAND.BEREITSCHAFT;
      phaseIndex = 0;
    }
    geaendert();
    return true;
  }

  /** Rekrut meldet sich am Stand bereit; startet die aktuelle Phase («Feuer frei»). */
  function bereitMelden({ rolle, amStand }) {
    if (zustand !== ZUSTAND.BEREITSCHAFT) return { ok: false, grund: 'falscher_zustand' };
    if (rolle !== SCHUETZENROLLE) return { ok: false, grund: 'falsche_rolle' };
    if (!amStand) return { ok: false, grund: 'nicht_am_stand' };
    zustand = ZUSTAND.SCHIESSEN;
    restzeit = PHASEN[phaseIndex].zeitlimit;
    geaendert();
    return { ok: true };
  }

  function phaseAbschliessen() {
    restzeit = null;
    if (phaseIndex < PHASEN.length - 1) {
      phaseIndex++;
      zustand = ZUSTAND.BEREITSCHAFT;
    } else {
      zustand = ZUSTAND.AUSWERTUNG;
      ergebnis = berechneErgebnis(schuesse);
    }
  }

  function schussPruefen(payload, amStand) {
    const shotId = payload?.shotId;
    if (shotId === undefined || shotId === null) return { gewertet: false, grund: 'ungueltig' };
    if (bekannteShotIds.has(shotId)) return { gewertet: false, grund: 'duplikat' };
    bekannteShotIds.add(shotId);
    if (zustand !== ZUSTAND.SCHIESSEN) return { gewertet: false, grund: 'kein_feuerbefehl' };
    if (payload.shooterRole !== SCHUETZENROLLE) return { gewertet: false, grund: 'falsche_rolle' };
    if (!amStand) return { gewertet: false, grund: 'nicht_am_stand' };
    return null;
  }

  function schussVerbuchen(eintrag) {
    const schuss = { nr: schuesse.length + 1, phase: phaseIndex, ...eintrag };
    schuesse.push(schuss);
    const phase = PHASEN[phaseIndex];
    const phaseFertig = schuesse.filter((s) => s.phase === phaseIndex).length >= phase.schuss;
    if (phaseFertig) phaseAbschliessen();
    geaendert();
    return { gewertet: true, schuss, phaseFertig };
  }

  /** Verarbeitet ein hit:confirmed-Ereignis. `amStand` meldet die Integration (Position des Schützen). */
  function treffer(payload, { amStand = true } = {}) {
    const abgelehnt = schussPruefen(payload, amStand);
    if (abgelehnt) return abgelehnt;
    if (payload.targetId !== eigeneScheibe) {
      return schussVerbuchen({
        shotId: payload.shotId,
        ergebnis: 'fremdscheibe',
        targetId: payload.targetId,
        zone: payload.zone ?? null,
        punkte: 0,
        distance: payload.distance ?? null,
      });
    }
    const zone = payload.zone in ZONEN ? payload.zone : 'Scheibenrand';
    return schussVerbuchen({
      shotId: payload.shotId,
      ergebnis: 'treffer',
      targetId: payload.targetId,
      zone,
      punkte: punkteFuerZone(zone),
      distance: payload.distance ?? null,
    });
  }

  /** Verarbeitet ein shot:missed-Ereignis. */
  function fehlschuss(payload, { amStand = true } = {}) {
    const abgelehnt = schussPruefen(payload, amStand);
    if (abgelehnt) return abgelehnt;
    return schussVerbuchen({ shotId: payload.shotId, ergebnis: 'fehlschuss', targetId: null, zone: null, punkte: 0, distance: null });
  }

  function tick(dt) {
    if (zustand !== ZUSTAND.SCHIESSEN || restzeit === null) return;
    restzeit = Math.max(0, restzeit - dt);
    if (restzeit > 0) return;
    const phase = PHASEN[phaseIndex];
    const offen = phase.schuss - schuesse.filter((s) => s.phase === phaseIndex).length;
    for (let i = 0; i < offen; i++) {
      schuesse.push({
        nr: schuesse.length + 1,
        phase: phaseIndex,
        shotId: null,
        ergebnis: 'nicht_geschossen',
        targetId: null,
        zone: null,
        punkte: 0,
        distance: null,
      });
    }
    phaseAbschliessen();
    geaendert();
  }

  /** Nach der Auswertung: Übung ab Bereitschaft Phase 1 wiederholen (ohne erneute Einweisung). */
  function wiederholen() {
    if (zustand !== ZUSTAND.AUSWERTUNG) return false;
    schuesse = [];
    ergebnis = null;
    phaseIndex = 0;
    restzeit = null;
    zustand = ZUSTAND.BEREITSCHAFT;
    geaendert();
    return true;
  }

  reset();

  return {
    reset,
    einweisungStarten,
    einweisungWeiter,
    bereitMelden,
    treffer,
    fehlschuss,
    tick,
    wiederholen,
    get zustand() {
      return snapshot();
    },
  };
}
