// Alpenwacht – Schiessstand-Anlage im Tal (östlich der Strasse, Schussrichtung nach Osten = +X,
// weg von Strasse und Kaserne). Low-Poly, an den Prototyp angeglichen.
import * as T from 'three';
import { createZielscheibe, zoneAusLokalPunkt, SCHEIBE } from './zielscheibe.js';
import { createSchild, createSchildAufPfosten } from './schild.js';
import { createSoldatFigur } from './figur.js';
import { createRifleModel } from './gewehr.js';

export const LAYOUT = Object.freeze({
  schusslinieX: 19.5,
  scheibenX: 44.5,
  distanz: 25,
  bahnenZ: [-4, -8, -12, -16, -20],
  kugelfangX: 48,
  ausbilder: { x: 17.2, z: -9.6 },
  flaeche: { x0: 6, x1: 60, z0: -30, z1: 6 },
});

/** Bereich, in dem keine Bäume des Tals stehen sollen. */
export function istSchiessstandFlaeche(x, z) {
  const f = LAYOUT.flaeche;
  return x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1;
}

export function scheibenId(nummer) {
  return `schiessstand-scheibe-${nummer}`;
}

/** Schützenposition (Standmarkierung) einer Bahn. */
export function standPosition(nummer) {
  return new T.Vector3(LAYOUT.schusslinieX, 0, LAYOUT.bahnenZ[nummer - 1]);
}

function std(color, roughness = 0.9) {
  return new T.MeshStandardMaterial({ color, roughness });
}

function quader(parent, w, h, d, material, x, y, z) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Wall mit trapezförmigem Querschnitt, entlang der Z-Achse (Länge) – Querschnitt in X/Y. */
function wallZ(parent, { basis, krone, hoehe, laenge, material, kronenMaterial }) {
  const s = new T.Shape();
  s.moveTo(-basis / 2, 0);
  s.lineTo(basis / 2, 0);
  s.lineTo(krone / 2, hoehe);
  s.lineTo(-krone / 2, hoehe);
  s.closePath();
  const geo = new T.ExtrudeGeometry(s, { depth: laenge, bevelEnabled: false });
  geo.translate(0, 0, -laenge / 2);
  const m = new T.Mesh(geo, material);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  if (kronenMaterial) {
    const krone3d = new T.Mesh(new T.BoxGeometry(krone + 0.3, 0.25, laenge), kronenMaterial);
    krone3d.position.y = hoehe;
    m.add(krone3d);
  }
  return m;
}

export function createSchiessstandAnlage() {
  const g = new T.Group();
  g.name = 'Schiessstand';
  const L = LAYOUT;
  const zMitte = (L.bahnenZ[0] + L.bahnenZ[L.bahnenZ.length - 1]) / 2;
  const zLaenge = L.bahnenZ[0] - L.bahnenZ[L.bahnenZ.length - 1] + 4;

  const kies = std(0xb9b09a);
  const beton = std(0x9c9d95, 0.8);
  const erde = std(0xa68d66);
  const gras = std(0x6c8752);
  const holz = std(0x7a6447);
  const gelb = std(0xe9c94a, 0.6);

  // Kiesfläche und Schützenplattform
  quader(g, L.kugelfangX - 15, 0.04, zLaenge + 6, kies, (15 + L.kugelfangX) / 2, 0.02, zMitte);
  quader(g, 3.2, 0.08, zLaenge, beton, L.schusslinieX - 0.2, 0.04, zMitte);

  // Trennwände, Auflagen, Standmarkierungen und Standbalken mit Nummern
  for (let i = 0; i <= L.bahnenZ.length; i++) {
    const z = L.bahnenZ[0] + 2 - i * 4;
    quader(g, 2.4, 1.3, 0.08, beton, L.schusslinieX + 0.3, 0.65, z);
    quader(g, 0.12, 2.7, 0.12, beton, L.schusslinieX + 1.45, 1.35, z);
  }
  quader(g, 0.16, 0.16, zLaenge, beton, L.schusslinieX + 1.45, 2.75, zMitte);
  L.bahnenZ.forEach((z, i) => {
    quader(g, 0.5, 0.06, 1.0, holz, L.schusslinieX + 1.0, 1.0, z);
    quader(g, 0.06, 0.95, 0.06, holz, L.schusslinieX + 1.0, 0.5, z);
    const markierung = quader(g, 0.7, 0.012, 0.9, gelb, L.schusslinieX, 0.085, z);
    markierung.castShadow = false;
    const nummer = createSchild({
      breite: 0.5,
      hoehe: 0.4,
      zeilen: [{ text: String(i + 1), fett: true }],
      hintergrund: '#1d2b2c',
      rand: '#c6df99',
      textfarbe: '#f2f0e8',
    });
    nummer.rotation.y = -Math.PI / 2;
    nummer.position.set(L.schusslinieX + 1.37, 2.45, z);
    g.add(nummer);
  });

  // Zeigerstand-Mauer vor der Scheibenreihe (schützt den Graben, blockiert zu tiefe Schüsse)
  quader(g, 0.4, 0.85, zLaenge, beton, L.scheibenX - 1.2, 0.425, zMitte);

  // Scheiben
  const scheiben = new Map();
  L.bahnenZ.forEach((z, i) => {
    const s = createZielscheibe({ id: scheibenId(i + 1), nummer: i + 1 });
    s.root.position.set(L.scheibenX, 0, z);
    s.root.rotation.y = -Math.PI / 2;
    g.add(s.root);
    scheiben.set(s.id, s);
  });

  // Kugelfang (Erdwall mit Graskrone) und Seitenwälle
  const kugelfang = wallZ(g, { basis: 7, krone: 1.6, hoehe: 6, laenge: zLaenge + 8, material: erde, kronenMaterial: gras });
  kugelfang.position.set(L.kugelfangX + 3.5, 0, zMitte);
  for (const z of [L.bahnenZ[0] + 5.5, L.bahnenZ[L.bahnenZ.length - 1] - 5.5]) {
    const seitenwall = wallZ(g, { basis: 3, krone: 0.8, hoehe: 2.2, laenge: L.kugelfangX - 22, material: gras });
    seitenwall.rotation.y = Math.PI / 2;
    seitenwall.position.set((22 + L.kugelfangX) / 2, 0, z);
  }

  // Standaufsicht-Häuschen
  const huette = new T.Group();
  huette.position.set(13.5, 0, L.bahnenZ[L.bahnenZ.length - 1] - 4.5);
  g.add(huette);
  quader(huette, 4, 2.6, 3, std(0xc4bfa7), 0, 1.3, 0);
  quader(huette, 4.5, 0.25, 3.5, std(0x465b58), 0, 2.72, 0);
  quader(huette, 1.6, 0.8, 0.05, std(0x344b50, 0.4), 0.6, 1.6, 1.52);
  quader(huette, 0.9, 1.9, 0.05, std(0x5a4a38), -1.2, 0.95, 1.52);

  // Waffenablage beim Ausbilder mit Ausstellungsgewehr
  quader(g, 0.7, 0.05, 1.5, holz, 16.3, 0.9, -6.2);
  for (const [dx, dz] of [[-0.3, -0.65], [0.3, -0.65], [-0.3, 0.65], [0.3, 0.65]]) quader(g, 0.05, 0.9, 0.05, holz, 16.3 + dx, 0.45, -6.2 + dz);
  const ablageGewehr = createRifleModel();
  ablageGewehr.rotation.z = Math.PI / 2;
  ablageGewehr.position.set(16.25, 0.95, -6.1);
  g.add(ablageGewehr);

  // Schiessfahne: rot und hochgezogen, solange Schiessbetrieb herrscht
  const fahnenX = 23;
  const fahnenZ = L.bahnenZ[0] + 4;
  quader(g, 0.1, 8, 0.1, std(0xd8dcd3, 0.5), fahnenX, 4, fahnenZ);
  const fahne = quader(g, 0.04, 1.0, 1.5, new T.MeshStandardMaterial({ color: 0xc8302b, roughness: 0.7, side: T.DoubleSide }), fahnenX, 1.2, fahnenZ + 0.78);
  let fahneZiel = 1.2;

  // Beschilderung an der Zufahrt (zur Strasse hin, −X)
  const eingang = createSchildAufPfosten({
    breite: 2.6,
    hoehe: 1.1,
    zeilen: [
      { text: 'SCHIESSANLAGE', fett: true, groesse: 1.2 },
      { text: 'Grundausbildung · 25 m · 5 Scheiben', groesse: 0.8 },
    ],
  });
  eingang.rotation.y = -Math.PI / 2;
  eingang.position.set(9.5, 0, L.bahnenZ[0] + 3);
  g.add(eingang);
  const warnung = createSchildAufPfosten({
    breite: 2.2,
    hoehe: 1.2,
    hintergrund: '#f2f0e8',
    rand: '#c8302b',
    zeilen: [
      { text: 'ACHTUNG', fett: true, farbe: '#c8302b', groesse: 1.2 },
      { text: 'Schiessbetrieb bei roter Fahne', groesse: 0.8 },
      { text: 'Betreten der Bahn verboten', groesse: 0.8 },
    ],
  });
  warnung.rotation.y = -Math.PI / 2;
  warnung.position.set(9.5, 0, L.bahnenZ[L.bahnenZ.length - 1] - 1);
  g.add(warnung);
  const distanz = createSchildAufPfosten(
    { breite: 0.9, hoehe: 0.5, zeilen: [{ text: '25 m', fett: true }] },
    { hoeheUnterkante: 0.4, pfosten: 1 },
  );
  distanz.rotation.y = -Math.PI / 2;
  distanz.position.set(L.schusslinieX + 2.6, 0, L.bahnenZ[0] + 2.6);
  g.add(distanz);

  // Ausbilder (Figur mit Barett, Gehörschutz und Klemmbrett) und zwei Rekruten auf den Nachbarständen
  const ausbilder = createSoldatFigur({ kopf: 'barett', ausruestung: 'klemmbrett', gehoerschutz: true });
  ausbilder.position.set(L.ausbilder.x, 0, L.ausbilder.z);
  ausbilder.rotation.y = -Math.PI / 2 - 0.5;
  g.add(ausbilder);
  for (const nr of [1, 5]) {
    const r = createSoldatFigur({ kopf: 'helm', ausruestung: 'gewehr', haltung: 'anschlag', gehoerschutz: true });
    r.position.copy(standPosition(nr));
    r.rotation.y = Math.PI / 2;
    g.add(r);
  }

  for (const s of scheiben.values()) {
    s.zoneAusPunkt = (worldPoint) => {
      const p = new T.Vector3(worldPoint.x, worldPoint.y, worldPoint.z);
      s.root.worldToLocal(p);
      return zoneAusLokalPunkt(p.x, p.y - SCHEIBE.mitteHoehe);
    };
  }

  return {
    group: g,
    scheiben,
    ausbilder,
    setSchiessbetrieb(aktiv) {
      fahneZiel = aktiv ? 7.3 : 1.2;
    },
    update(dt) {
      for (const s of scheiben.values()) s.update(dt);
      fahne.position.y += (fahneZiel - fahne.position.y) * (1 - Math.exp(-dt * 2.5));
    },
    reset() {
      for (const s of scheiben.values()) s.leeren();
    },
  };
}
