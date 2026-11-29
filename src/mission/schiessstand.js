// Alpenwacht – Mission «Grundausbildung am Schiessstand» (Issue #2): verbindet Anlage,
// Missionslogik, Anzeige und die Treffer-Schnittstelle aus Issue #1.
//
// Konsumiert:  hit:confirmed { shotId, targetId, shooterRole, zone, hitPoint, distance, timestamp }
//              shot:missed   { shotId, shooterRole, timestamp }
// Sendet:      mission:zustand { mission, zustand, phase, feuerFrei, eigeneScheibe, verbleibend, restzeit, ergebnis }
import * as T from 'three';
import { on, emit } from '../core/events.js';
import { createSchiessstandAnlage, standPosition, scheibenId, LAYOUT, istSchiessstandFlaeche } from '../assets/schiessstand-anlage.js';
import { registriereZiel } from './zielregister.js';
import { createSchiessstandLogik, ZUSTAND, ZONEN, SCHUETZENROLLE } from './schiessstand-logik.js';
import { createSchiessstandPanel } from './schiessstand-panel.js';
import { startePlatzhalterTrefferquelle } from './platzhalter-trefferquelle.js';

export const EIGENER_STAND = 3;
const INFANTERIE = new Set(['Rekrut', 'Ausbilder']);

function hinweis(text) {
  // Nach den übrigen Tasten-Handlern schreiben, damit die Missionsmeldung sichtbar bleibt.
  setTimeout(() => {
    const n = document.querySelector('#notice');
    if (n) n.textContent = text;
  }, 0);
}

function createZielmarkierung() {
  const g = new T.Group();
  const mat = new T.MeshBasicMaterial({ color: 0xe9d58b });
  const pfeil = new T.Mesh(new T.ConeGeometry(0.32, 0.7, 4), mat);
  pfeil.rotation.x = Math.PI;
  g.add(pfeil);
  const ring = new T.Mesh(new T.TorusGeometry(0.6, 0.05, 6, 32), mat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -2.1;
  g.add(ring);
  return { g, ring };
}

/**
 * @param {object} o
 * @param {T.Scene} o.scene
 * @param {T.Camera} o.camera
 * @param {HTMLElement} o.domElement Canvas des Renderers
 * @param {boolean} [o.platzhalterTreffer] Platzhalter-Trefferquelle starten, bis #3 integriert ist
 */
export function initSchiessstand({ scene, camera, domElement, platzhalterTreffer = true }) {
  const anlage = createSchiessstandAnlage();
  scene.add(anlage.group);
  for (const s of anlage.scheiben.values()) registriereZiel({ id: s.id, colliders: s.colliders, zoneAusPunkt: s.zoneAusPunkt });

  const eigeneScheibe = scheibenId(EIGENER_STAND);
  const stand = standPosition(EIGENER_STAND);
  const ausbilderPos = new T.Vector3(LAYOUT.ausbilder.x, 0, LAYOUT.ausbilder.z);
  const spieler = new T.Vector3();
  let rolle = SCHUETZENROLLE;

  const amStand = () => Math.abs(spieler.x - stand.x) < 1.4 && Math.abs(spieler.z - stand.z) < 1.6;
  const beimAusbilder = () => Math.hypot(spieler.x - ausbilderPos.x, spieler.z - ausbilderPos.z) < 4;
  const imBereich = () => istSchiessstandFlaeche(spieler.x, spieler.z);

  let zustand;
  let neuZeichnen = true;
  const logik = createSchiessstandLogik({
    eigeneScheibe,
    onChange(z) {
      zustand = z;
      neuZeichnen = true;
      anlage.setSchiessbetrieb(z.feuerFrei);
      emit('mission:zustand', {
        mission: 'schiessstand',
        zustand: z.zustand,
        phase: z.zustand === ZUSTAND.AUSWERTUNG ? null : z.phase?.id ?? null,
        feuerFrei: z.feuerFrei,
        eigeneScheibe,
        verbleibend: z.verbleibend,
        restzeit: z.restzeit,
        ergebnis: z.ergebnis,
      });
    },
  });

  function weiter() {
    if (!logik.einweisungWeiter()) return false;
    if (logik.zustand.zustand === ZUSTAND.BEREITSCHAFT) hinweis(`Einweisung abgeschlossen. Beziehe Stand ${EIGENER_STAND}.`);
    return true;
  }
  function wiederholen() {
    if (!logik.wiederholen()) return false;
    anlage.reset();
    hinweis(`Übung wird wiederholt. Beziehe Stand ${EIGENER_STAND} und melde dich bereit (E).`);
    return true;
  }
  const panel = createSchiessstandPanel({ onWeiter: weiter, onWiederholen: wiederholen });

  const platzhalter = platzhalterTreffer
    ? startePlatzhalterTrefferquelle({
        camera,
        domElement,
        pruefObjekte: [anlage.group],
        schuetze: () => ({ rolle, position: spieler }),
      })
    : null;

  function ablehnungMelden(grund) {
    if (!imBereich()) return;
    if (grund === 'kein_feuerbefehl') hinweis('Feuer einstellen! Geschossen wird nur nach dem Befehl «Feuer frei».');
    else if (grund === 'falsche_rolle') hinweis('Nur der Rekrut schiesst in dieser Übung – wechsle zur Rolle Rekrut (Taste 1).');
    else if (grund === 'nicht_am_stand') hinweis(`Schüsse zählen nur von Stand ${EIGENER_STAND} aus.`);
  }

  function schussMelden(r) {
    const s = r.schuss;
    let text;
    if (s.ergebnis === 'treffer') text = `Schuss ${s.nr}: ${ZONEN[s.zone].label} – ${s.punkte} Punkte.`;
    else if (s.ergebnis === 'fremdscheibe') text = `Schuss ${s.nr}: fremde Scheibe – 0 Punkte. Ziele auf Scheibe ${EIGENER_STAND}!`;
    else text = `Schuss ${s.nr}: Fehlschuss – 0 Punkte.`;
    if (r.phaseFertig) text += logik.zustand.zustand === ZUSTAND.AUSWERTUNG ? ' Übung beendet.' : ' Phase beendet – Feuer einstellen.';
    hinweis(text);
  }

  on('hit:confirmed', (p) => {
    anlage.scheiben.get(p?.targetId)?.zeigeTreffer(p.hitPoint, p.zone);
    const r = logik.treffer(p, { amStand: amStand() });
    if (r.gewertet) schussMelden(r);
    else ablehnungMelden(r.grund);
  });
  on('shot:missed', (p) => {
    const r = logik.fehlschuss(p, { amStand: amStand() });
    if (r.gewertet) schussMelden(r);
    else ablehnungMelden(r.grund);
  });

  function interagieren() {
    if (!INFANTERIE.has(rolle)) return;
    const z = logik.zustand;
    if (z.zustand === ZUSTAND.BEREIT && beimAusbilder()) {
      logik.einweisungStarten();
      hinweis(rolle === 'Ausbilder' ? 'Du erteilst die Einweisung am Schiessstand.' : 'Wachtmeister Brunner erteilt die Einweisung.');
    } else if (z.zustand === ZUSTAND.EINWEISUNG) {
      weiter();
    } else if (z.zustand === ZUSTAND.BEREITSCHAFT && imBereich()) {
      const r = logik.bereitMelden({ rolle, amStand: amStand() });
      if (r.ok) {
        if (z.phaseIndex === 0) anlage.reset();
        hinweis(`Feuer frei! ${z.phase.titel}: ${z.phase.befehl}`);
      } else if (r.grund === 'falsche_rolle') hinweis('Nur der Rekrut schiesst – wechsle zur Rolle Rekrut (Taste 1).');
      else if (r.grund === 'nicht_am_stand') hinweis(`Beziehe zuerst Stand ${EIGENER_STAND} (gelbe Markierung).`);
    } else if (z.zustand === ZUSTAND.AUSWERTUNG && imBereich()) {
      wiederholen();
    }
  }
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyE' && !e.repeat) interagieren();
  });

  function naechsterSchritt(z) {
    if (!INFANTERIE.has(rolle)) return 'Diese Übung findet zu Fuss statt: wechsle zur Rolle Rekrut (Taste 1).';
    const zielen = platzhalter?.aktiv ? ` Zielen: Mauszeiger auf Scheibe ${EIGENER_STAND}, Klick feuert.` : '';
    switch (z.zustand) {
      case ZUSTAND.BEREIT:
        if (beimAusbilder()) return rolle === 'Ausbilder' ? 'Drücke E: Einweisung erteilen.' : 'Drücke E: beim Ausbilder melden und Einweisung erhalten.';
        return 'Gehe zum Schiessstand östlich der Strasse und melde dich beim Ausbilder (gelber Pfeil).';
      case ZUSTAND.EINWEISUNG:
        return 'Einweisung lesen – weiter mit E oder «Weiter».';
      case ZUSTAND.BEREITSCHAFT:
        if (rolle !== SCHUETZENROLLE) return 'Wechsle zur Rolle Rekrut (Taste 1) – nur der Rekrut schiesst.';
        if (!amStand()) return `Beziehe Stand ${EIGENER_STAND} (gelber Pfeil) und schaue zur Scheibe ${EIGENER_STAND}.`;
        return `${z.phase.titel}: ${z.phase.befehl} Drücke E, um dich bereit zu melden.`;
      case ZUSTAND.SCHIESSEN:
        if (rolle !== SCHUETZENROLLE) return 'Beobachte den Rekruten – wechsle zum Schiessen zur Rolle Rekrut (Taste 1).';
        if (!amStand()) return `Zurück an Stand ${EIGENER_STAND}! Schüsse zählen nur von dort.`;
        return `Feuer frei! Noch ${z.verbleibend} Schuss auf Scheibe ${EIGENER_STAND}.${zielen}`;
      case ZUSTAND.AUSWERTUNG:
        return z.ergebnis.bestanden
          ? 'Übung bestanden. Drücke E am Stand, um sie zu wiederholen.'
          : 'Nicht bestanden. Drücke E am Stand, um die Übung zu wiederholen.';
      default:
        return '';
    }
  }

  const markierung = createZielmarkierung();
  scene.add(markierung.g);
  let zeit = 0;
  let letzterText = '';
  let letzteSekunde = null;
  let letzteRolle = null;

  function update(dt, spielerPosition, aktuelleRolle) {
    spieler.copy(spielerPosition);
    rolle = aktuelleRolle;
    zeit += dt;
    logik.tick(dt);
    anlage.update(dt);
    anlage.ausbilder.visible = rolle !== 'Ausbilder';

    const z = zustand;
    const zuStand = z.zustand === ZUSTAND.BEREITSCHAFT && rolle === SCHUETZENROLLE;
    const ziel = zuStand ? stand : ausbilderPos;
    markierung.g.visible = INFANTERIE.has(rolle) && z.zustand !== ZUSTAND.SCHIESSEN && z.zustand !== ZUSTAND.EINWEISUNG;
    markierung.g.position.set(ziel.x, 2.6 + Math.sin(zeit * 3) * 0.15, ziel.z);
    markierung.g.rotation.y += dt * 1.5;
    markierung.ring.visible = zuStand;

    const text = naechsterSchritt(z);
    const sekunde = z.restzeit === null ? null : Math.ceil(z.restzeit);
    if (neuZeichnen || text !== letzterText || sekunde !== letzteSekunde || rolle !== letzteRolle) {
      panel.render(z, { rolle, naechsterSchritt: text });
      neuZeichnen = false;
      letzterText = text;
      letzteSekunde = sekunde;
      letzteRolle = rolle;
    }
  }

  function reset() {
    logik.reset();
    anlage.reset();
  }

  return { update, reset, anlage, get zustand() { return logik.zustand; } };
}
