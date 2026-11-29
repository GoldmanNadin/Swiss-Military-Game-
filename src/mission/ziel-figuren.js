// Alpenwacht – Trainingsziel, verbündete Figuren und Gegner (Konzept 08, Issue #24).
//
// Konsumiert: hit:confirmed, shot:missed
// Ziele:      registerTarget auf Klappziel, Kasernenrekruten und Posten am Pass
// Reaktion:   Klappziel fällt, Verbündeter geht in Deckung, Gegner auf «getroffen»
// Die Wertungsscheiben des Schiessstands bleiben eigene Ziele und kippen nicht.
import * as T from 'three';
import { on } from '../core/events.js';
import { registerTarget } from '../gameplay/targets.js';
import { createSoldatFigur } from '../assets/figur.js';
import { createKlappziel } from '../assets/klappziel.js';
import {
  KATEGORIE,
  REAKTION,
  createReaktionsliste,
  sichtbarePose,
} from './ziel-reaktion-logik.js';

const VERBUENDETE = Object.freeze([
  { id: 'kaserne-rekrut-1', name: 'Rekrut 1', x: -14, z: 4 },
  { id: 'kaserne-rekrut-2', name: 'Rekrut 2', x: -17, z: 4 },
  { id: 'kaserne-rekrut-3', name: 'Rekrut 3', x: -20, z: 4 },
  { id: 'kaserne-rekrut-4', name: 'Rekrut 4', x: -23, z: 4 },
]);

const GEGNER = Object.freeze([
  { id: 'pass-gegner-1', name: 'Posten 1', x: -6, z0: -92, z1: -80 },
  { id: 'pass-gegner-2', name: 'Posten 2', x: 8, z0: -84, z1: -96 },
]);

const LAMPE = Object.freeze({
  bereit: 0xd7e2c3,
  ausgebildet: 0xc6df99,
  deckung: 0xd2b15e,
  getroffen: 0x8d8680,
  gefallen: 0x8d8680,
});

const GEGNER_TARN = 0x4e463c;
const GEGNER_DUNKEL = 0x322e2a;
const AUSBILDUNGS_WEITE = 10;

function hinweis(text) {
  setTimeout(() => {
    const feld = document.querySelector('#notice');
    if (feld) feld.textContent = text;
  }, 0);
}

function lampeAn(gruppe) {
  const material = new T.MeshStandardMaterial({
    color: LAMPE.bereit,
    emissive: LAMPE.bereit,
    emissiveIntensity: 0.45,
    roughness: 0.5,
  });
  const lampe = new T.Mesh(new T.SphereGeometry(0.055, 10, 8), material);
  lampe.name = 'Zustandsanzeige';
  lampe.position.set(0, 1.92, 0);
  gruppe.add(lampe);
  return lampe;
}

function lampeSetzen(lampe, name) {
  const farbe = LAMPE[name] ?? LAMPE.bereit;
  lampe.material.color.setHex(farbe);
  lampe.material.emissive.setHex(farbe);
}

function figurAnlegen({ name, kategorie }) {
  const verbündet = kategorie === KATEGORIE.VERBUENDETER;
  const gruppe = createSoldatFigur({
    kopf: 'helm',
    ausruestung: 'gewehr',
    haltung: 'stehen',
    gehoerschutz: verbündet,
    abzeichen: verbündet,
    tarn: verbündet ? undefined : GEGNER_TARN,
    tarnDunkel: verbündet ? undefined : GEGNER_DUNKEL,
  });
  gruppe.name = name;
  const lampe = lampeAn(gruppe);
  return { gruppe, lampe };
}

/**
 * @param {{ scene: T.Scene, isPaused?: () => boolean }} o
 */
export function initZielFiguren({ scene, isPaused = () => false }) {
  const eintraege = [
    { id: 'training-klappziel-1', kategorie: KATEGORIE.TRAINING },
    ...VERBUENDETE.map((rekrut) => ({ id: rekrut.id, kategorie: KATEGORIE.VERBUENDETER })),
    ...GEGNER.map((posten) => ({ id: posten.id, kategorie: KATEGORIE.GEGNER })),
  ];
  const logik = createReaktionsliste(eintraege);

  const klappziel = createKlappziel({ id: 'training-klappziel-1' });
  klappziel.root.position.set(14, 0, 12);
  klappziel.root.rotation.y = -Math.PI / 2;
  scene.add(klappziel.root);

  const verbuendete = VERBUENDETE.map((rekrut) => {
    const figur = figurAnlegen({ name: rekrut.name, kategorie: KATEGORIE.VERBUENDETER });
    figur.gruppe.position.set(rekrut.x, 0, rekrut.z);
    figur.gruppe.rotation.y = Math.PI / 2;
    scene.add(figur.gruppe);
    return {
      ...rekrut,
      ...figur,
      kategorie: KATEGORIE.VERBUENDETER,
      ausgebildet: false,
      basisYaw: Math.PI / 2,
      uhr: rekrut.x,
    };
  });

  const gegner = GEGNER.map((posten) => {
    const figur = figurAnlegen({ name: posten.name, kategorie: KATEGORIE.GEGNER });
    figur.gruppe.position.set(posten.x, 0, posten.z0);
    scene.add(figur.gruppe);
    return {
      ...posten,
      ...figur,
      kategorie: KATEGORIE.GEGNER,
      zielZ: posten.z1,
    };
  });

  const figuren = [...verbuendete, ...gegner];

  function registrieren() {
    registerTarget(klappziel.id, klappziel.trefferObjekt, [{ name: 'Scheibe', minRadius: 0, maxRadius: 1 }]);
    for (const figur of figuren) registerTarget(figur.id, figur.gruppe, [{ name: 'Ziel', minRadius: 0, maxRadius: 2 }]);
  }
  registrieren();

  function poseAnwenden(figur) {
    const zustand = logik.zustand(figur.id);
    const pose = sichtbarePose(zustand);
    const lampe = zustand === REAKTION.BEREIT && figur.ausgebildet ? 'ausgebildet' : pose.lampe;
    lampeSetzen(figur.lampe, lampe);
    if (pose.neigung === 0) return;
    figur.gruppe.rotation.x = pose.neigung;
  }

  function anwenden(resultat) {
    if (!resultat.ok) return;
    if (resultat.kategorie === KATEGORIE.TRAINING) klappziel.setKlappe(resultat.pose.klappe);
    else {
      const figur = figuren.find((eintrag) => eintrag.id === resultat.id);
      if (figur) poseAnwenden(figur);
    }
    hinweis(resultat.meldung);
  }

  on('hit:confirmed', (payload) => {
    anwenden(logik.treffer(payload));
  });
  on('shot:missed', () => {
    logik.fehlschuss();
  });

  let laufzeit = 0;

  function update(dt) {
    if (!isPaused()) {
      laufzeit += dt;
      klappziel.update(dt);
      for (const rekrut of verbuendete) {
        if (logik.zustand(rekrut.id) !== REAKTION.BEREIT) continue;
        rekrut.gruppe.rotation.x = 0;
        rekrut.gruppe.rotation.y = rekrut.basisYaw + Math.sin(laufzeit * 1.3 + rekrut.uhr) * 0.05;
      }
      for (const posten of gegner) {
        if (logik.zustand(posten.id) !== REAKTION.BEREIT) continue;
        const ziel = posten.zielZ;
        const schritt = Math.sign(ziel - posten.gruppe.position.z) * 1.1 * dt;
        if (Math.abs(ziel - posten.gruppe.position.z) <= Math.abs(schritt) || schritt === 0) {
          posten.gruppe.position.z = ziel;
          posten.zielZ = ziel === posten.z0 ? posten.z1 : posten.z0;
        } else posten.gruppe.position.z += schritt;
        posten.gruppe.rotation.x = 0;
        posten.gruppe.rotation.y = posten.zielZ > posten.gruppe.position.z ? 0 : Math.PI;
      }
    } else klappziel.update(0);
  }

  function reset() {
    logik.reset();
    klappziel.reset();
    for (const rekrut of verbuendete) {
      rekrut.ausgebildet = false;
      rekrut.gruppe.position.set(rekrut.x, 0, rekrut.z);
      rekrut.gruppe.rotation.set(0, rekrut.basisYaw, 0);
      lampeSetzen(rekrut.lampe, 'bereit');
    }
    for (const posten of gegner) {
      posten.zielZ = posten.z1;
      posten.gruppe.position.set(posten.x, 0, posten.z0);
      posten.gruppe.rotation.set(0, 0, 0);
      lampeSetzen(posten.lampe, 'bereit');
    }
    registrieren();
  }

  function ausbilden(position) {
    const rekrut = verbuendete.find((eintrag) => (
      !eintrag.ausgebildet
      && logik.zustand(eintrag.id) === REAKTION.BEREIT
      && eintrag.gruppe.position.distanceTo(position) < AUSBILDUNGS_WEITE
    ));
    if (!rekrut) return null;
    rekrut.ausgebildet = true;
    lampeSetzen(rekrut.lampe, 'ausgebildet');
    return rekrut;
  }

  return { update, reset, ausbilden, registrieren };
}
