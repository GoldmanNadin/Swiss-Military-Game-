// Alpenwacht – Beschilderung mit selbst gezeichneter Canvas-Textur (keine fremden Grafiken).
import * as T from 'three';

/**
 * Erzeugt eine Schildtafel (Vorderseite +Z) mit Textzeilen.
 * @param {object} o
 * @param {number} o.breite Breite in Metern
 * @param {number} o.hoehe Höhe in Metern
 * @param {Array<{text: string, groesse?: number, fett?: boolean, farbe?: string}>} o.zeilen
 * @param {string} [o.hintergrund]
 * @param {string} [o.rand] Randfarbe
 * @param {string} [o.textfarbe]
 */
export function createSchild({ breite, hoehe, zeilen, hintergrund = '#f2f0e8', rand = '#1d2b2c', textfarbe = '#1d2b2c' }) {
  const px = 256;
  const w = Math.round(breite * px);
  const h = Math.round(hoehe * px);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  c.fillStyle = hintergrund;
  c.fillRect(0, 0, w, h);
  const randBreite = Math.max(6, Math.round(Math.min(w, h) * 0.05));
  c.strokeStyle = rand;
  c.lineWidth = randBreite;
  c.strokeRect(randBreite / 2, randBreite / 2, w - randBreite, h - randBreite);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const summe = zeilen.reduce((s, z) => s + (z.groesse ?? 1), 0);
  const einheit = (h - randBreite * 4) / summe;
  let y = randBreite * 2;
  for (const z of zeilen) {
    const zh = einheit * (z.groesse ?? 1);
    c.fillStyle = z.farbe ?? textfarbe;
    c.font = `${z.fett ? '700' : '500'} ${Math.round(zh * 0.62)}px system-ui, sans-serif`;
    c.fillText(z.text, w / 2, y + zh / 2, w - randBreite * 4);
    y += zh;
  }
  const textur = new T.CanvasTexture(canvas);
  textur.colorSpace = T.SRGBColorSpace;
  textur.anisotropy = 4;
  const vorne = new T.MeshStandardMaterial({ map: textur, roughness: 0.7 });
  const seite = new T.MeshStandardMaterial({ color: 0x55595a, roughness: 0.8 });
  const tafel = new T.Mesh(new T.BoxGeometry(breite, hoehe, 0.04), [seite, seite, seite, seite, vorne, seite]);
  tafel.castShadow = true;
  return tafel;
}

/** Schild auf einem oder zwei Pfosten; Ursprung am Boden, Vorderseite +Z. */
export function createSchildAufPfosten(optionen, { hoeheUnterkante = 1.2, pfosten = 2 } = {}) {
  const g = new T.Group();
  const tafel = createSchild(optionen);
  tafel.position.y = hoeheUnterkante + optionen.hoehe / 2;
  g.add(tafel);
  const pfostenMat = new T.MeshStandardMaterial({ color: 0x6b6f6c, roughness: 0.6, metalness: 0.3 });
  const xs = pfosten === 1 ? [0] : [-optionen.breite * 0.35, optionen.breite * 0.35];
  const ph = hoeheUnterkante + optionen.hoehe;
  for (const x of xs) {
    const p = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, ph, 8), pfostenMat);
    p.position.set(x, ph / 2, -0.04);
    p.castShadow = true;
    g.add(p);
  }
  return g;
}
