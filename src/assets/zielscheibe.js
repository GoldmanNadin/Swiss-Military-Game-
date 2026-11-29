// Alpenwacht – Zielscheibe mit Trefferzonen, Einschusslöchern und Zeigerkelle als Trefferanzeige.
//
// Lokale Koordinaten: Ursprung am Boden zwischen den Pfosten, Scheibe zeigt nach +Z.
// `trefferObjekt` (Scheibenmitte = Ursprung, Scheibe in der XY-Ebene) und `zonen` (radial)
// sind für registerTarget() aus src/gameplay/targets.js gedacht.
import * as T from 'three';
import { createSchild } from './schild.js';

export const SCHEIBE = Object.freeze({
  breite: 1.0,
  hoehe: 1.0,
  mitteHoehe: 1.5,
  radien: { zentrum: 0.1, innen: 0.25, aussen: 0.42 },
});

const KELLE_UNTEN = 0.45;
const KELLE_OBEN = 1.55;
const KELLE_FARBEN = { Zentrum: 0xe9c94a, Innenring: 0x9fd05a, Aussenring: 0xf1eee4, Scheibenrand: 0x8a8f8b };
const FARBEN = { Scheibenrand: 0xd6cdaa, Aussenring: 0xf1eee4, Innenring: 0x262a29, Zentrum: 0xf1eee4 };

/** Radiale Trefferzonen in Scheiben-Koordinaten, Format von registerTarget(). */
export const ZONEN_RADIAL = Object.freeze([
  { name: 'Zentrum', minRadius: 0, maxRadius: SCHEIBE.radien.zentrum },
  { name: 'Innenring', minRadius: SCHEIBE.radien.zentrum, maxRadius: SCHEIBE.radien.innen },
  { name: 'Aussenring', minRadius: SCHEIBE.radien.innen, maxRadius: SCHEIBE.radien.aussen },
  { name: 'Scheibenrand', minRadius: SCHEIBE.radien.aussen, maxRadius: Infinity },
]);

function zoneMaterial(farbe) {
  return new T.MeshStandardMaterial({ color: farbe, roughness: 0.85, emissive: 0xffa040, emissiveIntensity: 0 });
}

/**
 * @param {object} o
 * @param {string} o.id stabile targetId
 * @param {number} o.nummer Scheibennummer (Anzeige)
 */
export function createZielscheibe({ id, nummer }) {
  const root = new T.Group();
  root.name = `Zielscheibe ${nummer}`;

  const holz = new T.MeshStandardMaterial({ color: 0x7a6447, roughness: 0.9 });
  for (const x of [-0.58, 0.58]) {
    const pfosten = new T.Mesh(new T.BoxGeometry(0.08, 2.15, 0.08), holz);
    pfosten.position.set(x, 1.075, -0.12);
    pfosten.castShadow = true;
    root.add(pfosten);
  }
  const nummernSchild = createSchild({
    breite: 0.34,
    hoehe: 0.26,
    zeilen: [{ text: String(nummer), fett: true }],
    hintergrund: '#1d2b2c',
    rand: '#c6df99',
    textfarbe: '#f2f0e8',
  });
  nummernSchild.position.set(0, 2.3, -0.12);
  root.add(nummernSchild);

  // Die Scheibe selbst bewegt sich nicht: Folgeschüsse (alle 250 ms möglich) treffen immer dieselbe Fläche.
  const scheibe = new T.Group();
  scheibe.position.y = SCHEIBE.mitteHoehe;
  root.add(scheibe);

  // Zeigerkelle neben der Scheibe: kommt nach jedem Treffer hinter der Mauer hoch, Farbe = Zone.
  const kelle = new T.Group();
  kelle.position.set(-0.95, KELLE_UNTEN, 0.05);
  root.add(kelle);
  const stiel = new T.Mesh(new T.BoxGeometry(0.04, 1.0, 0.04), holz);
  stiel.position.y = -0.5;
  kelle.add(stiel);
  const kellenMat = new T.MeshStandardMaterial({ color: KELLE_FARBEN.Zentrum, roughness: 0.6, side: T.DoubleSide });
  const kellenScheibe = new T.Mesh(new T.CircleGeometry(0.16, 20), kellenMat);
  kelle.add(kellenScheibe);

  const zonen = {};
  const brett = new T.Mesh(new T.BoxGeometry(SCHEIBE.breite, SCHEIBE.hoehe, 0.03), zoneMaterial(FARBEN.Scheibenrand));
  brett.castShadow = true;
  scheibe.add(brett);
  zonen.Scheibenrand = brett;
  const { zentrum, innen, aussen } = SCHEIBE.radien;
  const ringe = [
    ['Aussenring', new T.RingGeometry(innen, aussen, 48)],
    ['Innenring', new T.RingGeometry(zentrum, innen, 48)],
    ['Zentrum', new T.CircleGeometry(zentrum, 32)],
  ];
  for (const [zone, geo] of ringe) {
    const m = new T.Mesh(geo, zoneMaterial(FARBEN[zone]));
    m.position.z = 0.017;
    scheibe.add(m);
    zonen[zone] = m;
  }
  const linienMat = new T.MeshBasicMaterial({ color: 0x3a3f3d });
  for (const r of [aussen, (innen + aussen) / 2]) {
    const linie = new T.Mesh(new T.RingGeometry(r - 0.004, r + 0.004, 64), linienMat);
    linie.position.z = 0.018;
    scheibe.add(linie);
  }
  const kreuzMat = new T.MeshBasicMaterial({ color: 0x8b908c });
  for (const [w, h] of [[0.06, 0.004], [0.004, 0.06]]) {
    const k = new T.Mesh(new T.PlaneGeometry(w, h), kreuzMat);
    k.position.z = 0.018;
    scheibe.add(k);
  }

  // Trefferanzeige: Einschusslöcher bleiben, der letzte Treffer wird mit einem Zeiger markiert.
  const lochGeo = new T.CircleGeometry(0.018, 12);
  const lochMat = new T.MeshBasicMaterial({ color: 0x0d0f0e });
  const lochHellMat = new T.MeshBasicMaterial({ color: 0xb7bcb8 });
  const zeiger = new T.Mesh(
    new T.RingGeometry(0.035, 0.06, 24),
    new T.MeshBasicMaterial({ color: 0xff6a1a, side: T.DoubleSide }),
  );
  zeiger.position.z = 0.021;
  zeiger.visible = false;
  scheibe.add(zeiger);
  const loecher = [];

  let kellenZeit = -1;
  let blinkZone = null;
  let blinkZeit = 0;
  const KELLEN_DAUER = 1.3;
  const tmp = new T.Vector3();

  function zeigeTreffer(hitPoint, zone) {
    tmp.set(hitPoint.x, hitPoint.y, hitPoint.z);
    scheibe.updateWorldMatrix(true, false);
    scheibe.worldToLocal(tmp);
    const loch = new T.Mesh(lochGeo, zone === 'Innenring' ? lochHellMat : lochMat);
    loch.position.set(tmp.x, tmp.y, 0.02);
    scheibe.add(loch);
    loecher.push(loch);
    zeiger.position.x = tmp.x;
    zeiger.position.y = tmp.y;
    zeiger.visible = true;
    kellenMat.color.setHex(KELLE_FARBEN[zone] ?? KELLE_FARBEN.Scheibenrand);
    kellenZeit = 0;
    if (blinkZone) blinkZone.material.emissiveIntensity = 0;
    blinkZone = zonen[zone] ?? null;
    blinkZeit = 0;
  }

  function leeren() {
    for (const l of loecher) scheibe.remove(l);
    loecher.length = 0;
    zeiger.visible = false;
    kellenZeit = -1;
    kelle.position.y = KELLE_UNTEN;
    if (blinkZone) blinkZone.material.emissiveIntensity = 0;
    blinkZone = null;
  }

  function update(dt) {
    if (kellenZeit >= 0) {
      kellenZeit += dt;
      const t = kellenZeit / KELLEN_DAUER;
      const hub = t < 0.15 ? t / 0.15 : t < 0.75 ? 1 : Math.max(0, 1 - (t - 0.75) / 0.25);
      kelle.position.y = KELLE_UNTEN + (KELLE_OBEN - KELLE_UNTEN) * hub;
      kelle.rotation.z = hub < 1 ? 0 : Math.sin(kellenZeit * 12) * 0.12;
      if (t >= 1) {
        kellenZeit = -1;
        kelle.position.y = KELLE_UNTEN;
        kelle.rotation.z = 0;
      }
    }
    if (blinkZone) {
      blinkZeit += dt;
      blinkZone.material.emissiveIntensity = Math.max(0, 0.9 * (1 - blinkZeit / 1.4)) * (Math.sin(blinkZeit * 18) > -0.3 ? 1 : 0.3);
      if (blinkZeit > 1.4) {
        blinkZone.material.emissiveIntensity = 0;
        blinkZone = null;
      }
    }
  }

  return { id, nummer, root, trefferObjekt: scheibe, zonen: ZONEN_RADIAL, zeigeTreffer, leeren, update, get trefferAnzahl() { return loecher.length; } };
}
