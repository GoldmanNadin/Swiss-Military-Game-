import * as T from 'three';

const targetsByObject = new WeakMap();
const registeredTargets = new Map();

function normaliseZones(zones) {
  return zones.map((zone) => ({
    name: zone.name ?? zone.id ?? 'Ziel',
    mesh: zone.mesh,
    minRadius: zone.minRadius ?? 0,
    maxRadius: zone.maxRadius ?? Infinity,
  }));
}

/**
 * Registriert ein Missionsziel für die Trefferprüfung.
 *
 * Zonen können entweder eigene Meshes oder radiale Bereiche in lokalen
 * Mesh-Koordinaten sein: { name, mesh } bzw. { name, minRadius, maxRadius }.
 */
export function registerTarget(targetId, mesh, zones = []) {
  if (!targetId || !mesh?.isObject3D) {
    throw new TypeError('registerTarget benötigt targetId und ein Three.js-Objekt.');
  }
  unregisterTarget(targetId);

  const target = { targetId, mesh, zones: normaliseZones(zones) };
  registeredTargets.set(targetId, target);
  mesh.traverse((object) => targetsByObject.set(object, target));
  target.zones.forEach((zone) => {
    zone.mesh?.traverse((object) => targetsByObject.set(object, target));
  });

  return () => unregisterTarget(targetId);
}

export function unregisterTarget(targetId) {
  const target = registeredTargets.get(targetId);
  if (!target) return;
  target.mesh.traverse((object) => targetsByObject.delete(object));
  target.zones.forEach((zone) => {
    zone.mesh?.traverse((object) => targetsByObject.delete(object));
  });
  registeredTargets.delete(targetId);
}

export function clearTargets() {
  [...registeredTargets.keys()].forEach(unregisterTarget);
}

function radialZone(target, hitPoint) {
  const localPoint = target.mesh.worldToLocal(hitPoint.clone());
  const radius = Math.hypot(localPoint.x, localPoint.y);
  return target.zones.find(
    (zone) => !zone.mesh && radius >= zone.minRadius && radius < zone.maxRadius,
  )?.name;
}

export function resolveTargetHit(intersection) {
  let object = intersection.object;
  let target;
  while (object && !target) {
    target = targetsByObject.get(object);
    object = object.parent;
  }
  if (!target) return null;

  const meshZone = target.zones.find(
    (zone) => zone.mesh && (zone.mesh === intersection.object || zone.mesh.getObjectById(intersection.object.id)),
  );
  return {
    targetId: target.targetId,
    zone: meshZone?.name ?? radialZone(target, intersection.point) ?? 'Ziel',
  };
}

export function isRegisteredTargetObject(object) {
  while (object) {
    if (targetsByObject.has(object)) return true;
    object = object.parent;
  }
  return false;
}

export const _test = { normaliseZones, radialZone, Vector3: T.Vector3 };
