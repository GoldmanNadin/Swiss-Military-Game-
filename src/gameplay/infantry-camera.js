import * as T from 'three';

const clamp = T.MathUtils.clamp;

function isDescendantOf(object, root) {
  while (object) {
    if (object === root) return true;
    object = object.parent;
  }
  return false;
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
    this.weapon = this.createPlaceholderWeapon();

    scene.add(camera);
    camera.add(this.weapon);
    this.bindEvents();
  }

  createPlaceholderWeapon() {
    // Platzhalter bis zum Waffenmodell aus dem Asset-Branch von Claude.
    const weapon = new T.Group();
    const material = new T.MeshStandardMaterial({ color: 0x263a38, roughness: 0.75 });
    const body = new T.Mesh(new T.BoxGeometry(0.13, 0.13, 0.8), material);
    body.position.set(0.28, -0.24, -0.62);
    weapon.add(body);
    const stock = new T.Mesh(new T.BoxGeometry(0.18, 0.18, 0.34), material);
    stock.position.set(0.3, -0.24, -0.18);
    weapon.add(stock);
    weapon.name = 'Gewehr-Platzhalter-GPT';
    weapon.visible = false;
    return weapon;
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
    this.weapon.visible = enabled && this.firstPerson;
    if (!enabled && document.pointerLockElement === this.canvas) document.exitPointerLock();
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

  update(dt) {
    if (!this.enabled) return;
    this.recoil *= Math.exp(-dt * 16);
    this.player.rotation.y = this.yaw;
    const focus = this.player.position.clone().add(new T.Vector3(0, 1.65, 0));
    const viewPitch = this.pitch + this.recoil;
    const viewRotation = new T.Euler(viewPitch, this.yaw, 0, 'YXZ');
    const direction = new T.Vector3(0, 0, -1).applyEuler(viewRotation);
    const inFirstPerson = this.firstPerson;

    if (inFirstPerson) {
      this.camera.position.copy(focus);
    } else {
      const distance = this.aiming ? 3.2 : 6.5;
      const shoulder = new T.Vector3(this.aiming ? 0.65 : 0, 0.7, distance)
        .applyEuler(new T.Euler(0, this.yaw, 0));
      const desired = focus.clone().add(shoulder);
      const toDesired = desired.clone().sub(focus);
      const desiredDistance = toDesired.length();
      this.raycaster.set(focus, toDesired.normalize());
      this.raycaster.far = desiredDistance;
      const obstruction = this.raycaster
        .intersectObjects(this.scene.children, true)
        .find((hit) => !isDescendantOf(hit.object, this.player) && !isDescendantOf(hit.object, this.camera));
      if (obstruction) {
        desired.copy(focus).addScaledVector(toDesired, Math.max(0.45, obstruction.distance - 0.25));
      }
      const smoothing = 1 - Math.exp(-dt * 18);
      this.camera.position.lerp(desired, smoothing);
    }

    this.camera.quaternion.setFromEuler(viewRotation);
    this.camera.fov = T.MathUtils.lerp(this.camera.fov, this.aiming ? 42 : 55, 1 - Math.exp(-dt * 12));
    this.camera.updateProjectionMatrix();
    this.weapon.visible = inFirstPerson;
    this.weapon.position.z = this.recoil * 2;
  }
}
