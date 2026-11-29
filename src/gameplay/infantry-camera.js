import * as T from 'three';
import { createRifleModel } from '../assets/gewehr.js';

const clamp = T.MathUtils.clamp;

// Augenhöhe der Infanterie. Die Third-Person-Kamera liegt auf dieser Ziellinie,
// damit ein waagrechter Blick eine Scheibe in Augenhöhe trifft.
export const INFANTRY_EYE_HEIGHT = 1.65;

const DIOPTER = new T.Vector3(0, 0.052, -0.005);
const KORN = new T.Vector3(0, 0.06, -0.595);
const SICHT_NEIGUNG = Math.atan2(KORN.y - DIOPTER.y, DIOPTER.z - KORN.z);

function isDescendantOf(object, root) {
  while (object) {
    if (object === root) return true;
    object = object.parent;
  }
  return false;
}

function pose(position, euler) {
  return {
    position,
    quaternion: new T.Quaternion().setFromEuler(euler),
  };
}

const VIEW_SCALE = 0.78;

function anschlagPose() {
  // Visierlinie (Diopter zum Korn) auf die Kameramitte (−Z) legen.
  // Das Modell ist in Metern; etwas weiter vor der Kamera bleibt das Visier lesbar.
  const quaternion = new T.Quaternion().setFromEuler(new T.Euler(-SICHT_NEIGUNG, 0, 0, 'YXZ'));
  const diopter = DIOPTER.clone().applyQuaternion(quaternion).multiplyScalar(VIEW_SCALE);
  const position = new T.Vector3(0, 0, -0.5).sub(diopter);
  return { position, quaternion };
}

const HIP_POSE = pose(new T.Vector3(0.24, -0.3, -0.5), new T.Euler(0.26, 0.14, -0.06, 'YXZ'));
const ADS_POSE = anschlagPose();

function addViewHands(rifle) {
  const material = new T.MeshStandardMaterial({ color: 0xd4b28c, roughness: 0.82 });
  const geometry = new T.BoxGeometry(0.058, 0.074, 0.048);
  for (const name of ['schusshand', 'stuetzhand']) {
    const hand = new T.Mesh(geometry, material);
    hand.name = name;
    hand.position.copy(rifle.userData.anker[name]);
    hand.castShadow = true;
    rifle.add(hand);
  }
}

export class InfantryCameraController {
  constructor({
    camera,
    scene,
    canvas,
    player,
    isPaused = () => false,
    onPauseChange,
    onPerspectiveChange,
  }) {
    this.camera = camera;
    this.scene = scene;
    this.canvas = canvas;
    this.player = player;
    this.isPaused = isPaused;
    this.onPauseChange = onPauseChange;
    this.onPerspectiveChange = onPerspectiveChange;
    this.enabled = true;
    this.started = false;
    this.firstPerson = false;
    this.aiming = false;
    this.yaw = player.rotation.y;
    this.pitch = 0;
    this.recoil = 0;
    this.mouseSensitivity = 1;
    this.invertY = false;
    this.raycaster = new T.Raycaster();
    this.viewRifle = createRifleModel();
    this.viewRifle.scale.setScalar(VIEW_SCALE);
    addViewHands(this.viewRifle);
    // Alias für bestehenden Code, der die Ego-Waffe direkt erwartet.
    this.weapon = this.viewRifle;

    scene.add(camera);
    camera.add(this.viewRifle);
    this.bindEvents();
  }

  bindEvents() {
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    this.canvas.addEventListener('pointerdown', (event) => {
      if (!this.enabled) return;
      if (!document.pointerLockElement) {
        this.lock();
        return;
      }
      if (event.button === 2) this.aiming = true;
    });
    addEventListener('pointerup', (event) => {
      if (event.button === 2) this.aiming = false;
    });
    addEventListener('mousemove', (event) => {
      if (!this.enabled || document.pointerLockElement !== this.canvas) return;
      const sensitivity = 0.002 * this.mouseSensitivity;
      this.yaw -= event.movementX * sensitivity;
      const verticalDirection = this.invertY ? 1 : -1;
      this.pitch = clamp(this.pitch + event.movementY * sensitivity * verticalDirection, -1.35, 1.35);
    });
    addEventListener('keydown', (event) => {
      if (!this.enabled || this.isPaused() || event.repeat) return;
      if (event.code === 'KeyV') {
        this.firstPerson = !this.firstPerson;
        this.onPerspectiveChange?.(this.firstPerson);
      }
    });
    document.addEventListener('pointerlockchange', () => {
      if (!this.enabled) return;
      const locked = document.pointerLockElement === this.canvas;
      if (locked) this.started = true;
      this.onPauseChange?.(this.started && !locked);
    });
  }

  lock() {
    return this.canvas.requestPointerLock();
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) {
      this.player.visible = true;
      this.viewRifle.visible = false;
      const visual = this.player.userData.visual;
      if (visual) visual.position.x = 0;
      if (document.pointerLockElement === this.canvas) document.exitPointerLock();
    }
  }

  setLookSettings({ mouseSensitivity, invertY }) {
    this.mouseSensitivity = mouseSensitivity;
    this.invertY = invertY;
  }

  kick() {
    this.recoil = Math.min(this.recoil + 0.035, 0.08);
  }

  getForward() {
    return new T.Vector3(0, 0, -1).applyEuler(new T.Euler(0, this.yaw, 0, 'YXZ'));
  }

  eyePosition() {
    return this.player.position.clone().add(new T.Vector3(0, INFANTRY_EYE_HEIGHT, 0));
  }

  haltungen() {
    return this.player.userData.visual?.userData.haltungen ?? null;
  }

  activeRifle() {
    if (this.firstPerson || !this.enabled) return this.viewRifle;
    const figur = this.haltungen()?.anschlag ?? this.haltungen()?.stehen;
    return figur?.getObjectByName('Sturmgewehr') ?? this.viewRifle;
  }

  getMuzzleWorldPosition() {
    const rifle = this.activeRifle();
    rifle.updateWorldMatrix(true, true);
    return rifle.localToWorld(rifle.userData.anker.muendung.clone());
  }

  aimPoint() {
    this.camera.updateMatrixWorld(true);
    this.raycaster.setFromCamera(new T.Vector2(0, 0), this.camera);
    const hit = this.raycaster
      .intersectObjects(this.scene.children, true)
      .find((item) => !isDescendantOf(item.object, this.player) && !isDescendantOf(item.object, this.camera));
    if (hit) return hit.point.clone();
    return this.camera.getWorldPosition(new T.Vector3()).addScaledVector(
      this.camera.getWorldDirection(new T.Vector3()),
      250,
    );
  }

  update(dt) {
    if (!this.enabled) return;
    this.recoil *= Math.exp(-dt * 16);
    this.player.rotation.y = this.yaw;
    const inFirstPerson = this.firstPerson;
    const viewPitch = this.pitch + this.recoil;
    const viewRotation = new T.Euler(viewPitch, this.yaw, 0, 'YXZ');
    const direction = new T.Vector3(0, 0, -1).applyEuler(viewRotation);
    const eye = this.eyePosition();

    this.player.visible = !inFirstPerson;
    const haltungen = this.haltungen();
    if (haltungen) {
      // Von hinten wäre das quer getragene Gewehr verdeckt. Die Figur hält es
      // deshalb im Anschlag; die rechte Maustaste holt die Ego-Waffe ins Visier.
      haltungen.stehen.visible = false;
      haltungen.anschlag.visible = !inFirstPerson;
      haltungen.anschlag.rotation.x = viewPitch;
    }

    if (inFirstPerson) {
      this.camera.position.copy(eye);
    } else {
      // Schulterkamera: rechts neben der Figur, nur knapp über Augenhöhe.
      // Die alte Lage (0,7 m höher, 6,5 m weiter hinten) legte das Fadenkreuz
      // ohne Neigung über eine Scheibe in Augenhöhe.
      const side = this.aiming ? 0.42 : 0.72;
      const lift = this.aiming ? 0.05 : 0.18;
      const distance = this.aiming ? 2.05 : 3.1;
      const yawOnly = new T.Euler(0, this.yaw, 0, 'YXZ');
      const right = new T.Vector3(1, 0, 0).applyEuler(yawOnly);
      const backward = new T.Vector3(0, 0, 1).applyEuler(yawOnly);
      const desired = eye.clone()
        .addScaledVector(right, side)
        .add(new T.Vector3(0, lift, 0))
        .addScaledVector(backward, distance);
      const toDesired = desired.clone().sub(eye);
      const desiredDistance = toDesired.length();
      this.raycaster.set(eye, toDesired.clone().normalize());
      this.raycaster.near = 0;
      this.raycaster.far = desiredDistance;
      const obstruction = this.raycaster
        .intersectObjects(this.scene.children, true)
        .find((hit) => !isDescendantOf(hit.object, this.player) && !isDescendantOf(hit.object, this.camera));
      if (obstruction) {
        desired.copy(eye).addScaledVector(
          toDesired.normalize(),
          Math.max(0.7, obstruction.distance - 0.25),
        );
      }
      const smoothing = 1 - Math.exp(-dt * 18);
      this.camera.position.lerp(desired, smoothing);
    }

    this.camera.quaternion.setFromEuler(viewRotation);
    this.camera.fov = T.MathUtils.lerp(this.camera.fov, this.aiming ? 42 : 55, 1 - Math.exp(-dt * 12));
    this.camera.updateProjectionMatrix();

    const poseTarget = this.aiming ? ADS_POSE : HIP_POSE;
    const weaponPosition = poseTarget.position.clone();
    weaponPosition.z += this.recoil * 0.35;
    const weaponBlend = 1 - Math.exp(-dt * (this.aiming ? 18 : 12));
    this.viewRifle.visible = inFirstPerson;
    this.viewRifle.position.lerp(weaponPosition, weaponBlend);
    this.viewRifle.quaternion.slerp(poseTarget.quaternion, weaponBlend);
  }
}
