// Alpenwacht – einfache Soldatenfigur mit menschlichen Proportionen (ca. 1,78 m), ohne Animationen.
// Ursprung zwischen den Füssen, Blickrichtung +Z.
import * as T from 'three';
import { createRifleModel } from './gewehr.js';

const TARN = 0x5d6544;
const TARN_DUNKEL = 0x464d35;
const HAUT = 0xc9a07e;

function mesh(parent, geo, farbe, x, y, z) {
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: farbe, roughness: 0.9 }));
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}

function arm(parent, seite, farbe) {
  const schulter = new T.Group();
  schulter.position.set(seite * 0.24, 1.42, 0);
  parent.add(schulter);
  mesh(schulter, new T.CapsuleGeometry(0.055, 0.26, 4, 8), farbe, 0, -0.17, 0);
  const ellbogen = new T.Group();
  ellbogen.position.y = -0.33;
  schulter.add(ellbogen);
  mesh(ellbogen, new T.CapsuleGeometry(0.048, 0.22, 4, 8), farbe, 0, -0.14, 0);
  mesh(ellbogen, new T.SphereGeometry(0.045, 8, 6), HAUT, 0, -0.3, 0);
  return { schulter, ellbogen };
}

/**
 * @param {object} [o]
 * @param {'helm'|'barett'} [o.kopf]
 * @param {'gewehr'|'klemmbrett'|null} [o.ausruestung]
 * @param {'stehen'|'anschlag'} [o.haltung]
 * @param {boolean} [o.gehoerschutz]
 * @param {number} [o.tarn] Uniformfarbe, Standard bleibt der bisherige Tarn
 * @param {number} [o.tarnDunkel]
 * @param {boolean} [o.abzeichen] helles Armband, Kennzeichen der Verbündeten
 */
export function createSoldatFigur({
  kopf = 'helm',
  ausruestung = null,
  haltung = 'stehen',
  gehoerschutz = false,
  tarn = TARN,
  tarnDunkel = TARN_DUNKEL,
  abzeichen = false,
} = {}) {
  const g = new T.Group();
  g.name = 'Soldat';

  for (const x of [-0.1, 0.1]) {
    mesh(g, new T.CapsuleGeometry(0.075, 0.62, 4, 8), tarn, x, 0.5, 0);
    mesh(g, new T.BoxGeometry(0.12, 0.1, 0.26), 0x2a2622, x, 0.05, 0.04);
  }
  mesh(g, new T.BoxGeometry(0.4, 0.2, 0.24), tarn, 0, 0.92, 0);
  mesh(g, new T.BoxGeometry(0.42, 0.05, 0.25), 0x2f2f28, 0, 1.0, 0);
  mesh(g, new T.BoxGeometry(0.44, 0.44, 0.26), tarn, 0, 1.24, 0);
  mesh(g, new T.BoxGeometry(0.38, 0.3, 0.06), tarnDunkel, 0, 1.26, 0.14);
  mesh(g, new T.CylinderGeometry(0.05, 0.055, 0.08, 8), HAUT, 0, 1.5, 0);
  const kopfMesh = mesh(g, new T.SphereGeometry(0.105, 14, 10), HAUT, 0, 1.63, 0);
  kopfMesh.scale.set(0.9, 1.08, 0.98);

  if (kopf === 'barett') {
    const barett = mesh(g, new T.CylinderGeometry(0.125, 0.11, 0.05, 16), 0x161718, -0.02, 1.73, 0);
    barett.rotation.z = 0.22;
    barett.scale.set(1, 1, 1.05);
  } else {
    const helm = mesh(g, new T.SphereGeometry(0.132, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), tarnDunkel, 0, 1.64, -0.005);
    helm.scale.set(1, 0.9, 1.08);
    mesh(g, new T.CylinderGeometry(0.14, 0.14, 0.02, 16), tarnDunkel, 0, 1.64, -0.005);
  }
  if (gehoerschutz) {
    for (const x of [-0.11, 0.11]) {
      const kapsel = mesh(g, new T.CylinderGeometry(0.045, 0.045, 0.04, 12), 0x1d1f1e, x, 1.62, 0);
      kapsel.rotation.z = Math.PI / 2;
    }
  }

  const links = arm(g, -1, tarn);
  const rechts = arm(g, 1, tarn);
  if (abzeichen) {
    const band = mesh(links.schulter, new T.CylinderGeometry(0.064, 0.064, 0.045, 12), 0xd5e0bf, 0, -0.14, 0);
    band.name = 'Abzeichen';
  }

  if (ausruestung === 'klemmbrett') {
    links.schulter.rotation.x = -0.35;
    links.ellbogen.rotation.x = -1.1;
    const brett = mesh(links.ellbogen, new T.BoxGeometry(0.24, 0.32, 0.015), 0x2f6fb5, 0.02, -0.32, 0.08);
    brett.rotation.x = -0.6;
  }
  if (ausruestung === 'gewehr') {
    const gewehr = createRifleModel();
    if (haltung === 'anschlag') {
      // Gewehr in Blickrichtung (+Z) an der rechten Schulter
      gewehr.rotation.y = Math.PI;
      gewehr.position.set(0.17, 1.47, 0.08);
      rechts.schulter.rotation.set(-0.5, 0, -0.35);
      rechts.ellbogen.rotation.x = -1.3;
      links.schulter.rotation.set(-1.3, 0, 0.55);
      links.ellbogen.rotation.x = -0.25;
    } else {
      // Gewehr schräg vor dem Körper
      gewehr.rotation.set(-Math.PI / 2 + 0.35, Math.PI, 0.9);
      gewehr.position.set(0.0, 1.12, 0.2);
      rechts.schulter.rotation.x = -0.5;
      rechts.ellbogen.rotation.x = -0.7;
      links.schulter.rotation.x = -0.6;
      links.ellbogen.rotation.x = -1.0;
    }
    g.add(gewehr);
  }
  return g;
}
