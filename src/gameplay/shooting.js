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
  constructor({
    scene,
    camera,
    getShooterPosition,
    getShooterRole,
    ignoredRoots = [],
    onFeedback,
    getMuzzlePosition = null,
  }) {
    this.scene = scene;
    this.camera = camera;
    this.getShooterPosition = getShooterPosition;
    this.getShooterRole = getShooterRole;
    this.ignoredRoots = ignoredRoots;
    this.onFeedback = onFeedback;
    this.getMuzzlePosition = getMuzzlePosition;
    this.raycaster = new T.Raycaster();
    this.reportOnce = createOutcomeGuard();
    this.lastShotAt = -Infinity;
    this.cooldownMs = 250;
  }

  collectHits() {
    return this.raycaster
      .intersectObjects(this.scene.children, true)
      .filter((hit) => !isDescendantOf(hit.object, this.ignoredRoots));
  }

  // Fadenkreuz bestimmt den Zielpunkt. Der Schuss startet an der Mündung und
  // läuft dorthin, damit er sichtbar dort trifft, wohin das Fadenkreuz zeigt.
  intersectAim() {
    this.raycaster.setFromCamera(new T.Vector2(0, 0), this.camera);
    this.raycaster.near = 0;
    this.raycaster.far = Infinity;
    const cameraHits = this.collectHits();
    const muzzle = this.getMuzzlePosition?.();
    if (!muzzle) return cameraHits;

    const aimPoint = cameraHits[0]?.point?.clone()
      ?? this.camera.getWorldPosition(new T.Vector3()).addScaledVector(
        this.camera.getWorldDirection(new T.Vector3()),
        250,
      );
    const direction = aimPoint.clone().sub(muzzle);
    const length = direction.length();
    if (length < 0.05) return cameraHits;

    this.raycaster.set(muzzle, direction.multiplyScalar(1 / length));
    this.raycaster.near = 0.02;
    this.raycaster.far = length + 0.3;
    const muzzleHits = this.collectHits();
    this.raycaster.near = 0;
    this.raycaster.far = Infinity;
    return muzzleHits;
  }

  fire(now = performance.now()) {
    if (now - this.lastShotAt < this.cooldownMs) return null;
    this.lastShotAt = now;

    const timestamp = Date.now();
    const shotId = createShotId(timestamp);
    const intersections = this.intersectAim();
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
