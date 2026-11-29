// Alpenwacht – Rolle Ausbilder: Übung leiten und auswerten (Issue #15).
//
// Start:       ui:mission-start { missionId: 'ausbilder-uebung' }
// Ziele:       registerTarget() auf die Scheiben der Schiessanlage (#11)
// Konsumiert:  hit:confirmed, shot:missed (nur shooterRole KI-Rekrut), ui:return-to-menu
// Sendet:      mission:zustand, mission:completed, mission:aborted
//              gleiches Abschlussformat wie der Schiessstand
// Markierung:  src/mission/zielmarkierung.js
// Overlay:     Briefing und Auswertung über openUiOverlay, damit die Maus frei bleibt
import * as T from 'three';
import { on, emit } from '../core/events.js';
import { registerTarget } from '../gameplay/targets.js';
import { LAYOUT, standPosition, istSchiessstandFlaeche } from '../assets/schiessstand-anlage.js';
import { createSoldatFigur } from '../assets/figur.js';
import { createZielmarkierung } from './zielmarkierung.js';
import { fehlpunktNebenScheibe, loeseKiSchuss, zielpunktAufScheibe } from './ausbilder-schuss.js';
import {
  BEFEHL,
  KI_ROLLE,
  MISSION_ID,
  REKRUTEN,
  TASTEN,
  ZUSTAND,
  abschlussPayload,
  createAusbilderLogik,
} from './ausbilder-uebung-logik.js';
import { befehlHinweis, createAusbilderPanel } from './ausbilder-uebung-panel.js';

export { MISSION_ID };

const KOMMANDO_RADIUS = 8;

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
 * @param {ReturnType<import('../assets/schiessstand-anlage.js').createSchiessstandAnlage>} o.anlage
 * @param {() => boolean} [o.isPaused]
 */
export function initAusbilderUebung({ scene, camera, anlage, isPaused = () => false }) {
  const raycaster = new T.Raycaster();
  const spieler = new T.Vector3();
  const kommandopunkt = new T.Vector3(LAYOUT.ausbilder.x, 0, LAYOUT.ausbilder.z);
  let rolle = 'Rekrut';
  let warAktiv = false;

  function zieleRegistrieren() {
    for (const scheibe of anlage.scheiben.values()) registerTarget(scheibe.id, scheibe.trefferObjekt, scheibe.zonen);
  }
  zieleRegistrieren();

  const figuren = REKRUTEN.map((rekrut) => {
    const group = createSoldatFigur({
      kopf: 'helm', ausruestung: 'gewehr', haltung: 'anschlag', gehoerschutz: true, abzeichen: true,
    });
    group.name = rekrut.name;
    const stand = standPosition(rekrut.stand);
    // Neben der Standmarkierung, nicht auf der Schusslinie, damit die Figur
    // sichtbar am Stand steht und den Schuss der Grundausbildung nicht verdeckt.
    const warte = stand.clone();
    warte.z += 1.5;
    group.position.copy(warte);
    group.rotation.y = Math.PI / 2;
    group.visible = true;
    const blitz = new T.Mesh(
      new T.SphereGeometry(0.07, 6, 6),
      new T.MeshBasicMaterial({ color: 0xffd27a }),
    );
    blitz.position.set(0.12, 1.5, 0.85);
    blitz.visible = false;
    group.add(blitz);
    scene.add(group);
    return { rekrut, group, stand, warte, blitz, blitzRest: 0 };
  });

  let snapshot = null;
  let neuZeichnen = true;
  const logik = createAusbilderLogik({
    onSchuss: verschiesse,
    onChange(z) {
      const vorher = snapshot?.zustand;
      snapshot = z;
      neuZeichnen = true;
      emit('mission:zustand', {
        missionId: MISSION_ID,
        zustand: z.zustand,
        durchgang: z.durchgang,
        befehl: z.erwartet,
        feuerFrei: z.feuerFrei,
        laeuft: z.laeuft,
        aktiv: z.aktiv,
        rekruten: z.rekruten,
      });
      if (z.zustand === ZUSTAND.AUSWERTUNG && vorher !== ZUSTAND.AUSWERTUNG && z.ergebnis) {
        emit('mission:completed', abschlussPayload(z.ergebnis));
        hinweis(z.ergebnis.bestanden
          ? 'Auswertung: die Übung ist bestanden. Die Übersicht zeigt Treffer, Punkte und «bestanden».'
          : 'Auswertung: nicht bestanden. Die Übersicht zeigt den Lernstand je Rekrut.');
      }
      zeichne();
    },
  });
  snapshot = logik.zustand;

  const panel = createAusbilderPanel({
    onVerstanden: () => {
      if (isPaused()) return;
      if (logik.briefingBestaetigen()) hinweis('Einweisung klar. Geh zum Schiessstand und befiehl «Stellung beziehen» (Z).');
    },
    onWiederholen: () => {
      if (isPaused()) return;
      wiederholen();
    },
  });
  const markierung = createZielmarkierung({ scene, camera, farbe: 0xe9d58b });

  function amPlatz() {
    return Math.hypot(spieler.x - kommandopunkt.x, spieler.z - kommandopunkt.z) <= KOMMANDO_RADIUS
      || istSchiessstandFlaeche(spieler.x, spieler.z);
  }

  function basis(wunsch) {
    return {
      shotId: wunsch.shotId,
      shooterRole: KI_ROLLE,
      rekrutId: wunsch.rekrutId,
      timestamp: Date.now(),
    };
  }

  function verschiesse(wunsch) {
    const figur = figuren.find((eintrag) => eintrag.rekrut.id === wunsch.rekrutId);
    const scheibe = anlage.scheiben.get(wunsch.targetId);
    const payload = basis(wunsch);
    emit('shot:fired', payload);
    if (!figur || !scheibe) {
      emit('shot:missed', payload);
      return;
    }
    const auge = figur.group.getWorldPosition(new T.Vector3());
    auge.y += 1.55;
    const ziel = wunsch.plan.ergebnis === 'treffer'
      ? zielpunktAufScheibe(scheibe.trefferObjekt, wunsch.plan.zone)
      : fehlpunktNebenScheibe(scheibe.trefferObjekt);
    scene.updateMatrixWorld(true);
    const resultat = loeseKiSchuss({
      scene,
      raycaster,
      auge,
      zielpunkt: ziel,
      ignorieren: figuren.map((eintrag) => eintrag.group),
    });
    figur.blitz.visible = true;
    figur.blitzRest = 0.08;
    if (resultat.art === 'treffer') {
      emit('hit:confirmed', {
        ...payload,
        targetId: resultat.targetId,
        zone: resultat.zone,
        hitPoint: resultat.hitPoint,
        distance: resultat.distance,
      });
    } else emit('shot:missed', payload);
  }

  on('hit:confirmed', (payload) => {
    if (payload?.shooterRole !== KI_ROLLE) return;
    logik.treffer(payload);
  });
  on('shot:missed', (payload) => {
    if (payload?.shooterRole !== KI_ROLLE) return;
    logik.fehlschuss(payload);
  });

  function befehlGeben(name) {
    const z = logik.zustand;
    if (!z.aktiv) return;
    if (z.zustand === ZUSTAND.BRIEFING) {
      hinweis('Zuerst die Einweisung bestätigen (E).');
      return;
    }
    if (rolle !== 'Ausbilder') {
      hinweis('Nur der Ausbilder leitet diese Übung. Wechsle zur Rolle Ausbilder (Taste 2).');
      return;
    }
    if (!amPlatz()) {
      hinweis('Geh auf die Schiessanlage (gelbe Markierung), bevor du Befehle gibst.');
      return;
    }
    const resultat = logik.befehl(name);
    if (!resultat.ok) {
      if (resultat.grund === 'falscher_befehl' && resultat.erwartet && TASTEN[resultat.erwartet]) {
        const taste = TASTEN[resultat.erwartet];
        hinweis(`Jetzt gilt: ${taste.taste} · ${taste.text}.`);
      } else if (resultat.grund === 'kein_feuer') hinweis('«Feuer einstellen» gilt nur während der Serie.');
      else hinweis('Dieser Befehl gilt jetzt nicht.');
      return;
    }
    if (name === BEFEHL.FEUER_FREI) {
      anlage.reset();
      hinweis('Feuer frei. Die Rekruten schiessen auf ihre Scheiben.');
    } else if (name === BEFEHL.STELLUNG) hinweis('Stellung beziehen. Die Rekruten gehen an ihre Stände.');
    else if (name === BEFEHL.FEUER_EIN) hinweis('Feuer einstellen. Offene Schüsse zählen 0 Punkte.');
  }

  function wiederholen() {
    if (logik.zustand.zustand !== ZUSTAND.AUSWERTUNG) return false;
    logik.start();
    hinweis('Die Übung beginnt von vorn. Bestätige die Einweisung.');
    return true;
  }

  function start() {
    const z = logik.zustand;
    if (z.laeuft) emit('mission:aborted', { missionId: MISSION_ID, grund: 'neu_gestartet', zustand: z.zustand });
    zieleRegistrieren();
    logik.start();
    hinweis('Ausbilder-Übung: Lies die Einweisung. Die Markierung führt dich zum Schiessstand.');
  }

  function reset(grund = 'neustart') {
    const z = logik.zustand;
    if (z.laeuft) emit('mission:aborted', { missionId: MISSION_ID, grund, zustand: z.zustand });
    logik.inaktiv();
    anlage.setSchiessbetrieb(false);
    zieleRegistrieren();
  }

  addEventListener('keydown', (event) => {
    if (event.repeat || isPaused()) return;
    const z = logik.zustand;
    if (!z.aktiv) return;
    if ((event.code === 'KeyE' || event.code === 'Enter') && z.zustand === ZUSTAND.BRIEFING) {
      if (logik.briefingBestaetigen()) hinweis('Einweisung klar. Geh zum Schiessstand und befiehl «Stellung beziehen» (Z).');
    } else if (event.code === 'KeyE' && z.zustand === ZUSTAND.AUSWERTUNG) wiederholen();
    else if (event.code === TASTEN[BEFEHL.STELLUNG].code) befehlGeben(BEFEHL.STELLUNG);
    else if (event.code === TASTEN[BEFEHL.FEUER_FREI].code) befehlGeben(BEFEHL.FEUER_FREI);
    else if (event.code === TASTEN[BEFEHL.FEUER_EIN].code) befehlGeben(BEFEHL.FEUER_EIN);
  });

  on('ui:mission-start', (payload) => {
    if (payload?.missionId === MISSION_ID) start();
    else if (payload?.missionId) reset('andere_mission');
  });
  on('ui:return-to-menu', () => reset('menue'));

  let letzterHinweis = '';
  let letzteRolle = null;

  function zeichne() {
    const z = logik.zustand;
    const text = befehlHinweis(z, { amPlatz: amPlatz(), rolle });
    panel.render(z, { hinweis: text });
    letzterHinweis = text;
    letzteRolle = rolle;
    neuZeichnen = false;
  }

  function bewege(dt) {
    const z = logik.zustand;
    const vorne = z.stellung === 'unterwegs' || z.stellung === 'bezogen' || z.zustand === ZUSTAND.SCHIESSEN || z.zustand === ZUSTAND.AUSWERTUNG;
    let alleDa = z.stellung === 'unterwegs';
    for (const figur of figuren) {
      figur.group.visible = true;
      const ziel = z.aktiv && vorne ? figur.stand : figur.warte;
      if (!isPaused()) {
        figur.group.position.lerp(ziel, 1 - Math.exp(-dt * 3));
        if (figur.blitzRest > 0) {
          figur.blitzRest -= dt;
          figur.blitz.visible = figur.blitzRest > 0;
        }
      }
      if (z.aktiv && figur.group.position.distanceTo(ziel) > 0.2) alleDa = false;
    }
    if (alleDa && !isPaused()) logik.stellungBezogen();
  }

  function update(dt, spielerPosition, aktuelleRolle) {
    spieler.copy(spielerPosition);
    const rolleNeu = aktuelleRolle !== rolle;
    rolle = aktuelleRolle;
    if (!isPaused()) logik.tick(dt);
    bewege(dt);

    const z = logik.zustand;
    if (z.aktiv) anlage.setSchiessbetrieb(z.feuerFrei);
    else if (warAktiv) anlage.setSchiessbetrieb(false);
    warAktiv = z.aktiv;

    const zeigen = z.aktiv && z.zustand !== ZUSTAND.AUSWERTUNG && !amPlatz();
    markierung.setZiel(zeigen ? { x: kommandopunkt.x, z: kommandopunkt.z } : null, { label: 'Schiessstand', ring: true });
    markierung.update(dt, spieler);

    const text = befehlHinweis(z, { amPlatz: amPlatz(), rolle });
    if (neuZeichnen || text !== letzterHinweis || rolleNeu) zeichne();
  }

  return {
    update,
    reset,
    start,
    aktiv: () => logik.zustand.aktiv,
    get zustand() {
      return logik.zustand;
    },
  };
}
