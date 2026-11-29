// Alpenwacht – Klappscheibe mit Trefferzonen und sichtbarer Trefferanzeige.
//
// Lokale Koordinaten: Ursprung am Boden zwischen den Pfosten, Scheibe zeigt nach +Z.
// Jede Zone ist ein eigenes Mesh mit userData { targetId, zone }; die Scheibe selbst
// (ausserhalb der Ringe) meldet zone 'rand'. So liefert ein Raycast direkt Ziel und Zone.
import * as T from 'three';
import { createSchild } from './schild.js';

export const SCHEIBE = Object.freeze({
  breite: 1.0,
  hoehe: 1.0,
  mitteHoehe: 1.5,
  radien: { zentrum: 0.1, innen: 0.25, aussen: 0.42 },
});

const FARBEN = { rand: 0xd6cdaa, aussen: 0xf1eee4, innen: 0x262a29, zentrum: 0xf1eee4 };

/** Zone aus einem Punkt in Scheiben-Koordinaten (Mitte = 0,0). */
export function zoneAusLokalPunkt(x, y) {
  const r = Math.hypot(x, y);
  const { zentrum, innen, aussen } = SCHEIBE.radien;
  if (r <= zentrum) return 'zentrum';
  if (r <= innen) return 'innen';
  if (r <= aussen) return 'aussen';
  if (Math.abs(x) <= SCHEIBE.breite / 2 && Math.abs(y) <= SCHEIBE.hoehe / 2) return 'rand';
  return null;
}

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

  // Scharnier an der Unterkante: Scheibe kippt nach hinten weg.
  const scharnier = new T.Group();
  scharnier.position.set(0, SCHEIBE.mitteHoehe - SCHEIBE.hoehe / 2, 0);
  root.add(scharnier);
  const scheibe = new T.Group();
  scheibe.position.y = SCHEIBE.hoehe / 2;
  scharnier.add(scheibe);

  const zonen = {};
  const brett = new T.Mesh(new T.BoxGeometry(SCHEIBE.breite, SCHEIBE.hoehe, 0.03), zoneMaterial(FARBEN.rand));
  brett.castShadow = true;
  scheibe.add(brett);
  zonen.rand = brett;
  const { zentrum, innen, aussen } = SCHEIBE.radien;
  const ringe = [
    ['aussen', new T.RingGeometry(innen, aussen, 48)],
    ['innen', new T.RingGeometry(zentrum, innen, 48)],
    ['zentrum', new T.CircleGeometry(zentrum, 32)],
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

  const colliders = [];
  for (const [zone, mesh] of Object.entries(zonen)) {
    mesh.userData.targetId = id;
    mesh.userData.zone = zone;
    colliders.push(mesh);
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

  let kippZeit = -1;
  let blinkZone = null;
  let blinkZeit = 0;
  const KIPP_DAUER = 0.75;
  const tmp = new T.Vector3();

  function zeigeTreffer(hitPoint, zone) {
    tmp.set(hitPoint.x, hitPoint.y, hitPoint.z);
    scheibe.updateWorldMatrix(true, false);
    scheibe.worldToLocal(tmp);
    const loch = new T.Mesh(lochGeo, zone === 'innen' ? lochHellMat : lochMat);
    loch.position.set(tmp.x, tmp.y, 0.02);
    scheibe.add(loch);
    loecher.push(loch);
    zeiger.position.x = tmp.x;
    zeiger.position.y = tmp.y;
    zeiger.visible = true;
    kippZeit = 0;
    if (blinkZone) blinkZone.material.emissiveIntensity = 0;
    blinkZone = zonen[zone] ?? null;
    blinkZeit = 0;
  }

  function leeren() {
    for (const l of loecher) scheibe.remove(l);
    loecher.length = 0;
    zeiger.visible = false;
    kippZeit = -1;
    scharnier.rotation.x = 0;
    if (blinkZone) blinkZone.material.emissiveIntensity = 0;
    blinkZone = null;
  }

  function update(dt) {
    if (kippZeit >= 0) {
      kippZeit += dt;
      const t = kippZeit / KIPP_DAUER;
      // schnell weg (Zeigerverfahren), kurz unten, dann wieder hoch
      const winkel = t < 0.3 ? t / 0.3 : t < 0.5 ? 1 : Math.max(0, 1 - (t - 0.5) / 0.5);
      scharnier.rotation.x = -winkel * 1.25;
      if (t >= 1) {
        kippZeit = -1;
        scharnier.rotation.x = 0;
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

  return { id, nummer, root, colliders, zeigeTreffer, leeren, update, get trefferAnzahl() { return loecher.length; } };
}
