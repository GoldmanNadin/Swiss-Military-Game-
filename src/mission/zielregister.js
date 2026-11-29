// Alpenwacht – Zielregister (Schnittstelle Mission ↔ Treffererkennung, siehe Issue #1).
// Die Mission registriert Ziele mit stabiler targetId und ihren Kollisions-Meshes.
// Die Treffererkennung (GPT, #3) prüft Raycasts dagegen und ermittelt targetId/zone
// über zielAusObjekt(). Alle übrigen Meshes der Szene gelten als Hindernis.

const ziele = new Map();

/**
 * @param {{ id: string, colliders: import('three').Object3D[], zoneAusPunkt?: (worldPoint) => string|null }} ziel
 * @returns {() => void} Abmelden
 */
export function registriereZiel(ziel) {
  if (ziele.has(ziel.id)) throw new Error(`targetId bereits registriert: ${ziel.id}`);
  ziele.set(ziel.id, ziel);
  return () => ziele.delete(ziel.id);
}

/** Alle Kollisions-Meshes registrierter Ziele (userData.targetId und userData.zone sind gesetzt). */
export function zielCollider() {
  return [...ziele.values()].flatMap((z) => z.colliders);
}

/** Ermittelt { targetId, zone } aus einem getroffenen Objekt (oder einem Vorfahren), sonst null. */
export function zielAusObjekt(objekt) {
  for (let o = objekt; o; o = o.parent) {
    const { targetId, zone } = o.userData ?? {};
    if (targetId && ziele.has(targetId)) return { targetId, zone: zone ?? null };
  }
  return null;
}

export function zielIds() {
  return [...ziele.keys()];
}

export function ziel(id) {
  return ziele.get(id) ?? null;
}
