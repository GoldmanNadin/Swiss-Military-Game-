// Alpenwacht – Schuss der KI-Rekruten auf eine registrierte Schiessstand-Scheibe (Issue #15).
// Zielt über registerTarget/resolveTargetHit, damit Zone und Trefferbild vom Schiessstand stammen.
import * as T from 'three';
import { resolveTargetHit } from '../gameplay/targets.js';

/** Sicher innerhalb der radialen Zonen aus src/assets/zielscheibe.js. */
export const ZONEN_RADIUS = Object.freeze({
  Zentrum: 0.02,
  Innenring: 0.17,
  Aussenring: 0.33,
  Scheibenrand: 0.46,
});

export function zielpunktAufScheibe(trefferObjekt, zone) {
  const radius = ZONEN_RADIUS[zone] ?? ZONEN_RADIUS.Zentrum;
  return trefferObjekt.localToWorld(new T.Vector3(radius, 0, 0.04));
}

export function fehlpunktNebenScheibe(trefferObjekt) {
  return trefferObjekt.localToWorld(new T.Vector3(0, 2.4, 0.04));
}

function gehoertZu(object, roots) {
  while (object) {
    if (roots.includes(object)) return true;
    object = object.parent;
  }
  return false;
}

/**
 * Verschiesst einen Raycast vom Auge zum Zielpunkt.
 * @returns {{ art: 'treffer' | 'fehlschuss', targetId: string | null, zone: string | null, hitPoint: object | null, distance: number | null }}
 */
export function loeseKiSchuss({ scene, raycaster, auge, zielpunkt, ignorieren = [] }) {
  const richtung = zielpunkt.clone().sub(auge);
  const distanz = richtung.length();
  const leer = { art: 'fehlschuss', targetId: null, zone: null, hitPoint: null, distance: null };
  if (distanz < 1e-4) return leer;
  raycaster.set(auge, richtung.normalize());
  raycaster.near = 0.3;
  raycaster.far = distanz + 0.5;
  const treffer = raycaster
    .intersectObjects(scene.children, true)
    .find((hit) => !gehoertZu(hit.object, ignorieren));
  if (!treffer) return leer;
  const ziel = resolveTargetHit(treffer);
  const hitPoint = { x: treffer.point.x, y: treffer.point.y, z: treffer.point.z };
  const distance = auge.distanceTo(treffer.point);
  if (!ziel) return { art: 'fehlschuss', targetId: null, zone: null, hitPoint, distance };
  return { art: 'treffer', targetId: ziel.targetId, zone: ziel.zone, hitPoint, distance };
}
