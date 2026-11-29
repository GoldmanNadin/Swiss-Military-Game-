// Alpenwacht – Missionslogik «Ausbilder: Übung leiten» (Issue #15).
// Reine Zustandsmaschine ohne Three.js und DOM. Die KI-Schüsse kommen als
// hit:confirmed / shot:missed herein; die Wertung rechnet die Mission selbst.
import { ZONEN, punkteFuerZone } from './schiessstand-logik.js';

export const MISSION_ID = 'ausbilder-uebung';
export const KI_ROLLE = 'KI-Rekrut';

export const ZUSTAND = Object.freeze({
  INAKTIV: 'inaktiv',
  BRIEFING: 'briefing',
  BEFEHL: 'befehl',
  SCHIESSEN: 'schiessen',
  AUSWERTUNG: 'auswertung',
});

export const BEFEHL = Object.freeze({
  STELLUNG: 'stellung',
  FEUER_FREI: 'feuer_frei',
  FEUER_EIN: 'feuer_ein',
});

/** Tasten, die die Integration auswertet. */
export const TASTEN = Object.freeze({
  [BEFEHL.STELLUNG]: { code: 'KeyZ', taste: 'Z', text: 'Stellung beziehen' },
  [BEFEHL.FEUER_FREI]: { code: 'KeyF', taste: 'F', text: 'Feuer frei' },
  [BEFEHL.FEUER_EIN]: { code: 'KeyX', taste: 'X', text: 'Feuer einstellen' },
});

export const SCHUSS_PRO_RUNDE = 5;
export const DURCHGAENGE = 3;
export const SCHUSS_TAKT = 0.45;
export const BESTEHEN = Object.freeze({ minQuote: 0.6, minPunkte: 40 });
export const MAX_PUNKTE = DURCHGAENGE * SCHUSS_PRO_RUNDE * ZONEN.Zentrum.punkte;

export const REKRUTEN = Object.freeze([
  Object.freeze({ id: 'rekrut-1', name: 'Rekrut 1', stand: 2, scheibe: 'schiessstand-ziel-2' }),
  Object.freeze({ id: 'rekrut-2', name: 'Rekrut 2', stand: 3, scheibe: 'schiessstand-ziel-3' }),
  Object.freeze({ id: 'rekrut-3', name: 'Rekrut 3', stand: 4, scheibe: 'schiessstand-ziel-4' }),
]);

/** Treffer je fünf Schuss. Die Quote steigt von Durchgang zu Durchgang. */
export const TREFFER_JE_DURCHGANG = Object.freeze({
  'rekrut-1': Object.freeze([2, 3, 4]),
  'rekrut-2': Object.freeze([1, 2, 4]),
  'rekrut-3': Object.freeze([2, 3, 4]),
});

const TREFFERMUSTER = Object.freeze({
  0: Object.freeze([0, 0, 0, 0, 0]),
  1: Object.freeze([0, 1, 0, 0, 0]),
  2: Object.freeze([1, 0, 1, 0, 0]),
  3: Object.freeze([1, 0, 1, 0, 1]),
  4: Object.freeze([1, 1, 0, 1, 1]),
  5: Object.freeze([1, 1, 1, 1, 1]),
});

/** Zone eines Treffers, wird in späteren Durchgängen enger. Index = Schuss in der Runde. */
const ZONEN_JE_DURCHGANG = Object.freeze([
  Object.freeze(['Scheibenrand', 'Aussenring', 'Aussenring', 'Innenring', 'Scheibenrand']),
  Object.freeze(['Aussenring', 'Innenring', 'Aussenring', 'Innenring', 'Zentrum']),
  Object.freeze(['Innenring', 'Innenring', 'Zentrum', 'Aussenring', 'Zentrum']),
]);

export const BRIEFING = Object.freeze({
  titel: 'Übung leiten',
  text:
    'Du leitest die Schiessübung für drei Rekruten an den Ständen 2, 3 und 4. ' +
    'Drei Durchgänge zu je fünf Schuss. Die Trefferquote steigt von Durchgang zu Durchgang, das ist der Lernfortschritt. ' +
    'Befehle am Schiessstand: Z Stellung beziehen, F Feuer frei, X Feuer einstellen. ' +
    `Ein Rekrut besteht mit mindestens ${Math.round(BESTEHEN.minQuote * 100)} Prozent Treffer im letzten Durchgang ` +
    `und mindestens ${BESTEHEN.minPunkte} Punkten. Die Übung ist bestanden, wenn alle drei bestehen.`,
});

const SOLL = REKRUTEN.length * SCHUSS_PRO_RUNDE;

export function schussPlan(rekrutId, durchgang, schussIndex) {
  const treffer = TREFFER_JE_DURCHGANG[rekrutId][durchgang];
  const triff = TREFFERMUSTER[treffer][schussIndex] === 1;
  if (!triff) return { ergebnis: 'fehlschuss', zone: null, punkte: 0 };
  const zone = ZONEN_JE_DURCHGANG[durchgang][schussIndex];
  return { ergebnis: 'treffer', zone, punkte: punkteFuerZone(zone) };
}

export function abschlussPayload(ergebnis) {
  return {
    missionId: MISSION_ID,
    bestanden: ergebnis.bestanden,
    punkte: ergebnis.punkte,
    maxPunkte: ergebnis.maxPunkte,
    treffer: ergebnis.treffer,
    schuss: ergebnis.schuss,
    ergebnis,
  };
}

/**
 * @param {object} [optionen]
 * @param {(wunsch: object) => void} [optionen.onSchuss] Integration verschiesst den Schuss und meldet das Ereignis zurück
 * @param {(zustand: object) => void} [optionen.onChange]
 */
export function createAusbilderLogik({ onSchuss = () => {}, onChange = () => {} } = {}) {
  let zustand = ZUSTAND.INAKTIV;
  let durchgang = 0;
  let erwartet = null;
  let stellung = 'warten';
  let schuesse = [];
  let ergebnis = null;
  let angefordert = 0;
  let schussUhr = 0;
  const bekannte = new Set();
  const erwartete = new Set();
  const schussZuRekrut = new Map();

  function statistik(rekrut) {
    const eigene = schuesse.filter((s) => s.rekrutId === rekrut.id);
    const durchgaenge = [];
    for (let d = 0; d < DURCHGAENGE; d += 1) {
      const liste = eigene.filter((s) => s.durchgang === d);
      const zeigen = liste.length > 0 || (d === durchgang && zustand === ZUSTAND.SCHIESSEN);
      if (!zeigen) continue;
      const treffer = liste.filter((s) => s.ergebnis === 'treffer').length;
      const punkte = liste.reduce((summe, s) => summe + s.punkte, 0);
      durchgaenge.push({
        nr: d + 1,
        treffer,
        schuss: liste.length,
        punkte,
        quote: liste.length ? treffer / liste.length : 0,
      });
    }
    const treffer = eigene.filter((s) => s.ergebnis === 'treffer').length;
    const punkte = eigene.reduce((summe, s) => summe + s.punkte, 0);
    const letzter = durchgaenge[DURCHGAENGE - 1];
    const bestanden = !!letzter
      && durchgaenge.length === DURCHGAENGE
      && letzter.schuss >= SCHUSS_PRO_RUNDE
      && letzter.quote >= BESTEHEN.minQuote
      && punkte >= BESTEHEN.minPunkte;
    return {
      id: rekrut.id,
      name: rekrut.name,
      stand: rekrut.stand,
      scheibe: rekrut.scheibe,
      treffer,
      punkte,
      schuss: eigene.length,
      maxPunkte: MAX_PUNKTE,
      durchgaenge,
      bestanden,
    };
  }

  function gesamt(rekruten = REKRUTEN.map(statistik)) {
    return {
      punkte: rekruten.reduce((summe, r) => summe + r.punkte, 0),
      maxPunkte: MAX_PUNKTE * REKRUTEN.length,
      treffer: rekruten.reduce((summe, r) => summe + r.treffer, 0),
      schuss: rekruten.reduce((summe, r) => summe + r.schuss, 0),
      bestanden: rekruten.every((r) => r.bestanden),
      rekruten,
    };
  }

  function snapshot() {
    const rekruten = REKRUTEN.map(statistik);
    return {
      zustand,
      durchgang: durchgang + 1,
      durchgangIndex: durchgang,
      erwartet,
      stellung,
      feuerFrei: zustand === ZUSTAND.SCHIESSEN,
      laeuft: zustand === ZUSTAND.BRIEFING || zustand === ZUSTAND.BEFEHL || zustand === ZUSTAND.SCHIESSEN,
      aktiv: zustand !== ZUSTAND.INAKTIV,
      rekruten,
      ergebnis,
      zwischenstand: gesamt(rekruten),
    };
  }

  function geaendert() {
    onChange(snapshot());
  }

  function leeren() {
    durchgang = 0;
    erwartet = null;
    stellung = 'warten';
    schuesse = [];
    ergebnis = null;
    angefordert = 0;
    schussUhr = 0;
    bekannte.clear();
    erwartete.clear();
    schussZuRekrut.clear();
  }

  function start() {
    leeren();
    zustand = ZUSTAND.BRIEFING;
    geaendert();
    return true;
  }

  function inaktiv() {
    leeren();
    zustand = ZUSTAND.INAKTIV;
    geaendert();
  }

  function briefingBestaetigen() {
    if (zustand !== ZUSTAND.BRIEFING) return false;
    zustand = ZUSTAND.BEFEHL;
    erwartet = BEFEHL.STELLUNG;
    stellung = 'warten';
    geaendert();
    return true;
  }

  function rundeVoll() {
    return REKRUTEN.every((rekrut) => schuesse.filter((s) => s.durchgang === durchgang && s.rekrutId === rekrut.id).length >= SCHUSS_PRO_RUNDE);
  }

  function rundeAbschliessen() {
    erwartete.clear();
    if (durchgang < DURCHGAENGE - 1) {
      durchgang += 1;
      zustand = ZUSTAND.BEFEHL;
      erwartet = BEFEHL.STELLUNG;
      stellung = 'warten';
      angefordert = 0;
      ergebnis = null;
    } else {
      zustand = ZUSTAND.AUSWERTUNG;
      erwartet = null;
      stellung = 'bezogen';
      ergebnis = gesamt();
    }
    geaendert();
  }

  function verbuchen(rekrut, felder) {
    schuesse.push({
      nr: schuesse.length + 1,
      durchgang,
      rekrutId: rekrut.id,
      targetId: rekrut.scheibe,
      ...felder,
    });
    if (rundeVoll()) rundeAbschliessen();
    else geaendert();
    return { gewertet: true, rundeFertig: zustand !== ZUSTAND.SCHIESSEN };
  }

  function annehmen(payload) {
    const shotId = payload?.shotId;
    if (shotId === undefined || shotId === null) return { gewertet: false, grund: 'ungueltig' };
    if (bekannte.has(shotId)) return { gewertet: false, grund: 'duplikat' };
    bekannte.add(shotId);
    if (zustand !== ZUSTAND.SCHIESSEN) return { gewertet: false, grund: 'kein_feuerbefehl' };
    if (!erwartete.has(shotId) || payload.shooterRole !== KI_ROLLE) return { gewertet: false, grund: 'fremd' };
    erwartete.delete(shotId);
    return null;
  }

  function rekrutZu(shotId) {
    const id = schussZuRekrut.get(shotId);
    return REKRUTEN.find((rekrut) => rekrut.id === id) ?? null;
  }

  function treffer(payload) {
    const abgelehnt = annehmen(payload);
    if (abgelehnt) return abgelehnt;
    const rekrut = rekrutZu(payload.shotId);
    if (!rekrut || payload.targetId !== rekrut.scheibe) {
      return verbuchen(rekrut ?? REKRUTEN[0], {
        shotId: payload.shotId,
        ergebnis: 'fremdscheibe',
        zone: null,
        punkte: 0,
        targetId: payload.targetId ?? null,
      });
    }
    const zone = payload.zone in ZONEN ? payload.zone : 'Scheibenrand';
    return verbuchen(rekrut, {
      shotId: payload.shotId,
      ergebnis: 'treffer',
      zone,
      punkte: punkteFuerZone(zone),
      targetId: payload.targetId,
    });
  }

  function fehlschuss(payload) {
    const abgelehnt = annehmen(payload);
    if (abgelehnt) return abgelehnt;
    const rekrut = rekrutZu(payload.shotId) ?? REKRUTEN[0];
    return verbuchen(rekrut, {
      shotId: payload.shotId,
      ergebnis: 'fehlschuss',
      zone: null,
      punkte: 0,
      targetId: null,
    });
  }

  function feuerEinstellen() {
    if (zustand !== ZUSTAND.SCHIESSEN) return { ok: false, grund: 'kein_feuer' };
    for (const rekrut of REKRUTEN) {
      const da = schuesse.filter((s) => s.durchgang === durchgang && s.rekrutId === rekrut.id).length;
      for (let i = da; i < SCHUSS_PRO_RUNDE; i += 1) {
        schuesse.push({
          nr: schuesse.length + 1,
          durchgang,
          rekrutId: rekrut.id,
          targetId: rekrut.scheibe,
          shotId: null,
          ergebnis: 'nicht_geschossen',
          zone: null,
          punkte: 0,
        });
      }
    }
    angefordert = SOLL;
    rundeAbschliessen();
    return { ok: true };
  }

  function befehl(name) {
    if (name === BEFEHL.FEUER_EIN) {
      if (zustand !== ZUSTAND.SCHIESSEN) return { ok: false, grund: 'kein_feuer' };
      return feuerEinstellen();
    }
    if (zustand !== ZUSTAND.BEFEHL) return { ok: false, grund: 'falscher_zustand' };
    if (name !== erwartet) return { ok: false, grund: 'falscher_befehl', erwartet };
    if (name === BEFEHL.STELLUNG) {
      stellung = 'unterwegs';
      geaendert();
      return { ok: true };
    }
    if (name === BEFEHL.FEUER_FREI) {
      zustand = ZUSTAND.SCHIESSEN;
      schussUhr = 0;
      angefordert = 0;
      geaendert();
      return { ok: true };
    }
    return { ok: false, grund: 'unbekannt' };
  }

  function stellungBezogen() {
    if (stellung !== 'unterwegs') return false;
    stellung = 'bezogen';
    erwartet = BEFEHL.FEUER_FREI;
    geaendert();
    return true;
  }

  function fordereSchuss() {
    const rekrut = REKRUTEN[angefordert % REKRUTEN.length];
    const index = Math.floor(angefordert / REKRUTEN.length);
    const plan = schussPlan(rekrut.id, durchgang, index);
    const shotId = `ki-${durchgang}-${rekrut.id}-${index}`;
    angefordert += 1;
    erwartete.add(shotId);
    schussZuRekrut.set(shotId, rekrut.id);
    onSchuss({ shotId, rekrutId: rekrut.id, targetId: rekrut.scheibe, plan, durchgang, index });
  }

  function tick(dt) {
    if (zustand !== ZUSTAND.SCHIESSEN || angefordert >= SOLL) return;
    schussUhr -= dt;
    if (schussUhr > 0) return;
    schussUhr = SCHUSS_TAKT;
    fordereSchuss();
  }

  return {
    start,
    inaktiv,
    briefingBestaetigen,
    befehl,
    stellungBezogen,
    treffer,
    fehlschuss,
    tick,
    get zustand() {
      return snapshot();
    },
  };
}
