import * as T from 'three';
import { emit } from '../core/events.js';
import { resolveTargetHit } from './targets.js';

let shotSequence = 0;

export function createShotId(timestamp = Date.now()) {
  shotSequence += 1;
  return `schuss-${timestamp}-${shotSequence}`;
}

export function createOutcomeGuard() {
  const completed = new Set();
  return (shotId, report) => {
    if (completed.has(shotId)) return false;
    completed.add(shotId);
    report();
    return true;
  };
}

function isDescendantOf(object, roots) {
  while (object) {
    if (roots.includes(object)) return true;
    object = object.parent;
  }
  return false;
}

export class ShootingSystem {
  constructor({ scene, camera, getShooterPosition, getShooterRole, ignoredRoots = [], onFeedback }) {
    this.scene = scene;
    this.camera = camera;
    this.getShooterPosition = getShooterPosition;
    this.getShooterRole = getShooterRole;
    this.ignoredRoots = ignoredRoots;
    this.onFeedback = onFeedback;
    this.raycaster = new T.Raycaster();
    this.reportOnce = createOutcomeGuard();
    this.lastShotAt = -Infinity;
    this.cooldownMs = 250;
  }

  fire(now = performance.now()) {
    if (now - this.lastShotAt < this.cooldownMs) return null;
    this.lastShotAt = now;

    const timestamp = Date.now();
    const shotId = createShotId(timestamp);
    this.raycaster.setFromCamera(new T.Vector2(0, 0), this.camera);
    const intersections = this.raycaster
      .intersectObjects(this.scene.children, true)
      .filter((hit) => !isDescendantOf(hit.object, this.ignoredRoots));
    const firstHit = intersections[0];
    const targetHit = firstHit ? resolveTargetHit(firstHit) : null;
    const basePayload = {
      shotId,
      shooterRole: this.getShooterRole(),
      timestamp,
    };
    emit('shot:fired', basePayload);

    this.reportOnce(shotId, () => {
      if (!targetHit) {
        emit('shot:missed', basePayload);
        this.onFeedback?.({ hit: false, shotId });
        return;
      }

      const shooterPosition = this.getShooterPosition();
      const payload = {
        ...basePayload,
        targetId: targetHit.targetId,
        zone: targetHit.zone,
        hitPoint: {
          x: firstHit.point.x,
          y: firstHit.point.y,
          z: firstHit.point.z,
        },
        distance: shooterPosition.distanceTo(firstHit.point),
      };
      emit('hit:confirmed', payload);
      this.onFeedback?.({ hit: true, zone: payload.zone, shotId });
    });

    return shotId;
  }
}
