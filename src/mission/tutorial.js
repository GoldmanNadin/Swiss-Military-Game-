// Alpenwacht – Tutorial «Grundausbildung Rekrut» (Issue #12): erkennt die geübten Eingaben,
// zeigt Schritt-Hinweise und führt mit der Zielmarkierung zum Schiessstand (#2).
//
// Konsumiert:  ui:mission-start { missionId: 'tutorial' }  startet; andere missionId bricht ein laufendes Tutorial ab
//              ui:return-to-menu                           bricht ab (Hauptmenü, #10)
//              shot:fired                                   Schritt «Schiessen»
// Sendet:      mission:zustand   { missionId, zustand, schritt, erledigt, gesamt, laeuft }
//              mission:completed { missionId, bestanden, punkte, maxPunkte, treffer, schuss, ergebnis }
//              mission:aborted   { missionId, grund, zustand }
// Eingaben werden nur beobachtet (Fenster-Listener, Kamerablickrichtung); Steuerung und Kamera bleiben unverändert.
import * as T from 'three';
import { on, emit } from '../core/events.js';
import { LAYOUT } from '../assets/schiessstand-anlage.js';
import { createTutorialLogik, SCHRITTE, T_ZUSTAND, TUTORIAL_ID } from './tutorial-logik.js';
import { createTutorialPanel } from './tutorial-panel.js';
import { createZielmarkierung } from './zielmarkierung.js';

export { TUTORIAL_ID };

/** Erster Wegpunkt auf der Strasse vor dem Startpunkt (0, 0, 35). */
export const WEGPUNKT_START = Object.freeze({ x: 0, z: 26 });
export const AUSBILDER = Object.freeze({ x: LAYOUT.ausbilder.x, z: LAYOUT.ausbilder.z });
const ERREICHT_RADIUS = 2.5;
const AUSBILDER_RADIUS = 4;
const UMSCHAUEN_WINKEL = 1.2;

function hinweis(text) {
  setTimeout(() => {
    const n = document.querySelector('#notice');
    if (n) n.textContent = text;
  }, 0);
}

/**
 * @param {object} o
 * @param {T.Scene} o.scene
 * @param {T.Camera} o.camera
 * @param {() => boolean} [o.isPaused]
 */
export function initTutorial({ scene, camera, isPaused = () => false }) {
  const markierung = createZielmarkierung({ scene, camera });
  const spieler = new T.Vector3();
  const blick = new T.Vector3();
  const blickVorher = new T.Vector3();
  let blickWinkel = 0;
  let blickBereit = false;
  let rolle = 'Rekrut';
  let warnung = '';

  const panel = createTutorialPanel({
    onBeginnen: beginnen,
    onUeberspringen: () => abbrechen('uebersprungen'),
  });

  const logik = createTutorialLogik({
    onChange(z) {
      blickWinkel = 0;
      blickBereit = false;
      panel.render(z, { warnung });
      emit('mission:zustand', {
        missionId: TUTORIAL_ID,
        zustand: z.zustand,
        schritt: z.schritt?.id ?? null,
        erledigt: z.erledigt,
        gesamt: z.gesamt,
        laeuft: z.laeuft,
      });
      if (z.schritt) hinweis(`${z.schritt.titel} (${z.schritt.taste}): ${z.schritt.hinweis}`);
      if (z.zustand === T_ZUSTAND.ABGESCHLOSSEN) {
        hinweis('Tutorial abgeschlossen. Drücke E beim Ausbilder, um die Schiessübung zu beginnen.');
        emit('mission:completed', {
          missionId: TUTORIAL_ID,
          bestanden: true,
          punkte: z.erledigt,
          maxPunkte: z.gesamt,
          treffer: null,
          schuss: null,
          ergebnis: { schritte: SCHRITTE.map((s) => s.id), dauerSekunden: z.dauerSekunden },
        });
      }
    },
  });

  const aktuell = () => logik.zustand.schritt?.id;
  const darfUeben = () => rolle === 'Rekrut';
  function melde(aktion) {
    if (darfUeben()) logik.melde(aktion);
  }

  function beginnen() {
    logik.briefingBestaetigen();
  }

  function abbrechen(grund) {
    const zustand = logik.zustand.zustand;
    if (logik.abbrechen()) emit('mission:aborted', { missionId: TUTORIAL_ID, grund, zustand });
  }

  function start() {
    abbrechen('neu_gestartet');
    logik.start();
    hinweis('Tutorial «Grundausbildung»: Lies das Briefing und beginne mit Enter.');
  }

  addEventListener('keydown', (e) => {
    if (e.repeat || isPaused()) return;
    if (e.code === 'Enter' && logik.zustand.zustand === T_ZUSTAND.BRIEFING) beginnen();
    else if (e.code === 'KeyV' && aktuell() === 'perspektive') melde('perspektive');
    else if (e.code === 'Escape' && aktuell() === 'pause') melde('pause');
  });
  addEventListener('pointerdown', (e) => {
    if (!isPaused() && e.button === 2 && aktuell() === 'zielen') melde('zielen');
  });
  // Mit aktiver Mauserfassung erreicht Esc die Seite nicht; die Pause zeigt sich als Freigabe der Maus.
  let erfasst = false;
  document.addEventListener('pointerlockchange', () => {
    const jetzt = !!document.pointerLockElement;
    if (erfasst && !jetzt && aktuell() === 'pause') melde('pause');
    erfasst = jetzt;
  });
  on('shot:fired', () => {
    if (aktuell() === 'schiessen') melde('schiessen');
  });

  on('ui:mission-start', (p) => {
    if (p?.missionId === TUTORIAL_ID) start();
    else abbrechen('andere_mission');
  });
  on('ui:return-to-menu', () => abbrechen('menue'));

  function update(dt, spielerPosition, aktuelleRolle) {
    spieler.copy(spielerPosition);
    const rolleNeu = aktuelleRolle !== rolle;
    rolle = aktuelleRolle;
    const z = logik.zustand;

    const neueWarnung = z.schritt && !darfUeben() ? 'Das Tutorial gilt für den Rekruten – wechsle zur Rolle Rekrut (Taste 1).' : '';
    if (neueWarnung !== warnung || (rolleNeu && z.laeuft)) {
      warnung = neueWarnung;
      panel.render(z, { warnung });
    }

    let ziel = null;
    let label = '';
    if (z.schritt?.id === 'bewegen') [ziel, label] = [WEGPUNKT_START, 'Wegpunkt'];
    else if (z.schritt?.id === 'schiessstand') [ziel, label] = [AUSBILDER, 'Schiessstand · Ausbilder'];
    markierung.setZiel(ziel, { label, ring: true });
    markierung.update(dt, spieler);

    if (!z.schritt || !darfUeben()) return;
    if (ziel) {
      const radius = z.schritt.id === 'schiessstand' ? AUSBILDER_RADIUS : ERREICHT_RADIUS;
      if (Math.hypot(ziel.x - spieler.x, ziel.z - spieler.z) < radius) melde(z.schritt.id);
    } else if (z.schritt.id === 'umschauen') {
      camera.getWorldDirection(blick);
      if (blickBereit) blickWinkel += blick.angleTo(blickVorher);
      blickVorher.copy(blick);
      blickBereit = true;
      if (blickWinkel >= UMSCHAUEN_WINKEL) melde('umschauen');
    }
  }

  /** Neustart des Einsatzes: ein laufendes Tutorial gilt als abgebrochen. */
  function reset(grund = 'neustart') {
    abbrechen(grund);
  }

  return {
    update,
    reset,
    start,
    get zustand() {
      return logik.zustand;
    },
  };
}
