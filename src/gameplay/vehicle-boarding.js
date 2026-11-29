// Ein- und Aussteigen ohne Three.js, damit Abstand, Stillstand und freier Platz
// in Node geprüft werden können. Positionen sind { x, z } in Metern.

export const BOARD_RANGE = 5.5;
export const STOP_SPEED = 0.45;
export const LAND_HEIGHT = 1.6;

const EXIT_OFFSETS = [
  { x: 2.8, z: 0.4 },
  { x: -2.8, z: 0.4 },
  { x: 0.2, z: 3.4 },
  { x: -0.2, z: -3.6 },
  { x: 3.8, z: 1.2 },
  { x: -3.8, z: 1.2 },
  { x: 3.2, z: 3.2 },
  { x: -3.2, z: 3.2 },
];

export function horizontalDistance(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

export function nearestBoardable(position, vehicles, range = BOARD_RANGE) {
  let best = null;
  let bestDistance = range;
  for (const vehicle of vehicles) {
    const distance = horizontalDistance(position, vehicle);
    if (distance <= bestDistance) {
      best = vehicle;
      bestDistance = distance;
    }
  }
  return best;
}

export function canDisembark({ typ, speed, height = 0 }) {
  if (speed > STOP_SPEED) return { ok: false, reason: 'anhalten' };
  if (typ === 'helikopter' && height > LAND_HEIGHT) return { ok: false, reason: 'landen' };
  return { ok: true, reason: '' };
}

export function denyText(reason) {
  if (reason === 'anhalten') return 'Zum Aussteigen anhalten';
  if (reason === 'landen') return 'Zum Aussteigen zuerst landen';
  if (reason === 'platz') return 'Kein freier Platz zum Aussteigen';
  return '';
}

export function boardingPrompt({ onFoot, nearby, occupied }) {
  if (onFoot) return nearby ? 'F: Einsteigen' : '';
  if (!occupied) return '';
  const check = canDisembark(occupied);
  return check.ok ? 'F: Aussteigen' : denyText(check.reason);
}

/** Lokal +X ist rechts, +Z ist hinten. `yaw` ist die Drehung um Y. */
export function chooseExitSpot(origin, yaw, isBlocked, offsets = EXIT_OFFSETS) {
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  for (const offset of offsets) {
    const point = {
      x: origin.x + offset.x * cos + offset.z * sin,
      z: origin.z - offset.x * sin + offset.z * cos,
    };
    if (!isBlocked(point)) return point;
  }
  return null;
}
