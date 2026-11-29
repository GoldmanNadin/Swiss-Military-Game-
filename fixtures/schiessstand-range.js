import * as T from 'three';
import { on } from '../src/core/events.js';
import { InfantryCameraController } from '../src/gameplay/infantry-camera.js';
import { createInfantryVisual } from '../src/gameplay/infantry-visual.js';
import { ShootingSystem } from '../src/gameplay/shooting.js';
import { clearTargets, registerTarget } from '../src/gameplay/targets.js';

// Der Kameracontroller registriert DOM-Hörer. Im Node-Test gibt es kein Fenster.
function installDomStub() {
  if (globalThis.__alpenwachtDomStub) return;
  globalThis.addEventListener = () => {};
  globalThis.removeEventListener = () => {};
  globalThis.document = {
    addEventListener() {},
    removeEventListener() {},
    pointerLockElement: null,
    exitPointerLock() {},
  };
  globalThis.__alpenwachtDomStub = true;
}

function settle(controller) {
  for (let step = 0; step < 24; step += 1) controller.update(1);
  controller.scene.updateMatrixWorld(true);
}

/**
 * Richtet das Fadenkreuz auf einen Punkt. Die Kamera liegt auf der Ziellinie
 * durch die Augen; die Schussrichtung ist die Kameramitte.
 */
export function aimCrosshairAt(controller, point) {
  for (let pass = 0; pass < 6; pass += 1) {
    settle(controller);
    const origin = controller.camera.getWorldPosition(new T.Vector3());
    const delta = point.clone().sub(origin);
    controller.yaw = Math.atan2(-delta.x, -delta.z);
    controller.pitch = Math.atan2(delta.y, Math.hypot(delta.x, delta.z));
  }
  settle(controller);
}

export function crosshairError(camera, point) {
  camera.updateMatrixWorld(true);
  const origin = new T.Vector3().setFromMatrixPosition(camera.matrixWorld);
  const direction = new T.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  const toPoint = point.clone().sub(origin);
  const closest = origin.clone().addScaledVector(direction, toPoint.dot(direction));
  return closest.distanceTo(point);
}

let shotClock = 0;

/**
 * Schiessstand ohne WebGL: echte Kamera, echter Raycast, registrierte Zielscheibe.
 * `distance` ist der Abstand der Scheibenmitte vom Schützenstandpunkt auf der Z-Achse.
 */
export function createRange({ distance, firstPerson, level = false }) {
  installDomStub();
  clearTargets();

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(55, 16 / 9, 0.1, 450);
  const player = new T.Group();
  player.position.set(0, 0, 0);
  const visual = createInfantryVisual(0);
  player.add(visual);
  player.userData.visual = visual;
  scene.add(player);

  const controller = new InfantryCameraController({
    camera,
    scene,
    canvas: {
      addEventListener() {},
      requestPointerLock() { return Promise.resolve(); },
    },
    player,
    onPauseChange() {},
    onPerspectiveChange() {},
  });
  controller.firstPerson = firstPerson;
  controller.yaw = 0;
  controller.pitch = 0;

  const targetCenter = new T.Vector3(0, 1.65, -distance);
  const target = new T.Mesh(
    new T.BoxGeometry(1.2, 1.2, 0.08),
    new T.MeshBasicMaterial(),
  );
  target.position.copy(targetCenter);
  target.name = `Ziel-${distance}m`;
  scene.add(target);
  const unregister = registerTarget(`ziel-${distance}m-${firstPerson ? 'ego' : 'third'}`, target, [
    { name: 'Zentrum', minRadius: 0, maxRadius: 0.2 },
    { name: 'Innenring', minRadius: 0.2, maxRadius: 0.45 },
    { name: 'Aussenring', minRadius: 0.45, maxRadius: Infinity },
  ]);

  const shooting = new ShootingSystem({
    scene,
    camera,
    getShooterPosition: () => player.position.clone().add(new T.Vector3(0, 1.4, 0)),
    getShooterRole: () => 'Rekrut',
    ignoredRoots: [player, camera],
    getMuzzlePosition: () => controller.getMuzzleWorldPosition(),
  });

  if (level) settle(controller);
  else aimCrosshairAt(controller, targetCenter);

  return {
    scene,
    camera,
    player,
    controller,
    targetCenter,
    distance,
    firstPerson,
    aimError: () => crosshairError(camera, targetCenter),
    addObstacle() {
      const origin = camera.getWorldPosition(new T.Vector3());
      const obstacle = new T.Mesh(
        new T.BoxGeometry(2.4, 2.4, 0.3),
        new T.MeshBasicMaterial(),
      );
      obstacle.position.lerpVectors(origin, targetCenter, 0.62);
      obstacle.name = 'Hindernis';
      scene.add(obstacle);
      scene.updateMatrixWorld(true);
      return obstacle;
    },
    fire() {
      shotClock += 1000;
      scene.updateMatrixWorld(true);
      return shooting.fire(shotClock);
    },
    dispose() {
      unregister();
      clearTargets();
    },
  };
}

export function captureShotEvents() {
  const events = [];
  const record = (type) => (payload) => {
    events.push({ type, shotId: payload.shotId, zone: payload.zone, distance: payload.distance });
  };
  const stopFired = on('shot:fired', record('shot:fired'));
  const stopHit = on('hit:confirmed', record('hit:confirmed'));
  const stopMissed = on('shot:missed', record('shot:missed'));
  return {
    events,
    forShot(shotId) {
      return events.filter((event) => event.shotId === shotId);
    },
    stop() {
      stopFired();
      stopHit();
      stopMissed();
    },
  };
}
