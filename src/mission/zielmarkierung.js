// Alpenwacht – wiederverwendbare 3D-Zielmarkierung (Wegpunkt) für Missionen (Issue #12).
// Schwebender Pfeil mit Bodenring und optionaler Bildschirm-Beschriftung «Name · 42 m».
// Liegt man ausserhalb des Sichtfelds, bleibt die Beschriftung am Bildrand mit Richtungspfeil.
// Die 3D-Teile liegen auf eigener Ebene, damit Raycasts (Treffer, Kamerakollision) sie ignorieren.
import * as T from 'three';
import './zielmarkierung.css';

export const EBENE_MARKIERUNG = 1;

/**
 * @param {object} o
 * @param {T.Scene} o.scene
 * @param {T.Camera} o.camera
 * @param {number} [o.farbe]
 */
export function createZielmarkierung({ scene, camera, farbe = 0xe9d58b }) {
  camera.layers.enable(EBENE_MARKIERUNG);
  const g = new T.Group();
  g.name = 'Zielmarkierung';
  const mat = new T.MeshBasicMaterial({ color: farbe });
  const pfeil = new T.Mesh(new T.ConeGeometry(0.32, 0.7, 4), mat);
  pfeil.rotation.x = Math.PI;
  const ring = new T.Mesh(new T.TorusGeometry(0.6, 0.05, 6, 32), mat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -2.1;
  g.add(pfeil, ring);
  g.traverse((o) => o.layers.set(EBENE_MARKIERUNG));
  g.visible = false;
  scene.add(g);

  const label = document.createElement('div');
  label.className = 'zm-label';
  label.hidden = true;
  document.body.append(label);

  const zielpunkt = new T.Vector3();
  let ziel = null;
  let beschriftung = '';
  let zeit = 0;
  const p = new T.Vector3();

  /**
   * @param {{x:number, z:number} | null} position Zielpunkt am Boden, null blendet aus
   * @param {{ label?: string, ring?: boolean }} [optionen]
   */
  function setZiel(position, { label: text = '', ring: mitRing = true } = {}) {
    ziel = position ? zielpunkt.set(position.x, 0, position.z) : null;
    beschriftung = text;
    ring.visible = mitRing;
    g.visible = !!ziel;
    if (!ziel || !text) label.hidden = true;
  }

  function update(dt, spielerPosition) {
    if (!ziel) return;
    zeit += dt;
    g.position.set(ziel.x, 2.6 + Math.sin(zeit * 3) * 0.15, ziel.z);
    g.rotation.y += dt * 1.5;
    if (!beschriftung) return;

    const distanz = Math.hypot(ziel.x - spielerPosition.x, ziel.z - spielerPosition.z);
    p.set(ziel.x, 2.2, ziel.z).project(camera);
    const hinter = p.z > 1;
    let x = (p.x + 1) / 2;
    let y = (1 - p.y) / 2;
    if (hinter) {
      x = 1 - x;
      y = 0.9;
    }
    const rand = 0.06;
    const ausserhalb = hinter || x < rand || x > 1 - rand || y < rand || y > 1 - rand;
    x = Math.min(1 - rand, Math.max(rand, x));
    y = Math.min(1 - rand, Math.max(rand + 0.08, y));
    const links = ausserhalb && x <= rand ? '◂ ' : '';
    const rechts = ausserhalb && x >= 1 - rand ? ' ▸' : '';
    label.textContent = `${links}${beschriftung} · ${Math.round(distanz)} m${rechts}`;
    label.classList.toggle('zm-rand', ausserhalb);
    label.style.left = `${x * 100}%`;
    label.style.top = `${y * 100}%`;
    label.hidden = false;
  }

  function entfernen() {
    scene.remove(g);
    label.remove();
  }

  return {
    setZiel,
    update,
    entfernen,
    get ziel() {
      return ziel;
    },
  };
}
