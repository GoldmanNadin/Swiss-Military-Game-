import * as T from 'three';
import './style.css';
import { InfantryCameraController } from './src/gameplay/infantry-camera.js';
import { createInfantryVisual } from './src/gameplay/infantry-visual.js';
import { ShootingSystem } from './src/gameplay/shooting.js';
import { clearTargets } from './src/gameplay/targets.js';
import { createCombatHud } from './src/ui/combat-hud.js';
import { createGameMenu } from './src/ui/game-menu.js';
import {
  hasOpenUiOverlay,
  installOverlayPointerLockGuard,
  isUiOverlayOpen,
} from './src/ui/overlay.js';
import './src/audio/index.js';
import { installE2EHook } from './src/e2e-hook.js';
import { on } from './src/core/events.js';
// Schiessstand-Mission (Issue #2)
import { initSchiessstand } from './src/mission/schiessstand.js';
import { istSchiessstandFlaeche } from './src/assets/schiessstand-anlage.js';
// Tutorial Grundausbildung (Issue #12), Start über ui:mission-start { missionId: 'tutorial' }
import { initTutorial } from './src/mission/tutorial.js';
import { on } from './src/core/events.js';
import { initAusbilderUebung, MISSION_ID as AUSBILDER_ID } from './src/mission/ausbilder-uebung.js';

const scene = new T.Scene();
scene.background = new T.Color('#a6c2c9');
scene.fog = new T.Fog('#a6c2c9', 100, 270);

const camera = new T.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 450);
const renderer = new T.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.querySelector('#scene').append(renderer.domElement);
installOverlayPointerLockGuard();

scene.add(new T.HemisphereLight(0xd7eef5, 0x536045, 2.5));
const sun = new T.DirectionalLight(0xffe9c8, 3);
sun.position.set(45, 90, 30);
scene.add(sun);

function box(w, h, d, color, x = 0, y = 0, z = 0, parent = scene) {
  const mesh = new T.Mesh(
    new T.BoxGeometry(w, h, d),
    new T.MeshStandardMaterial({ color, roughness: 0.88 }),
  );
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function cone(r, h, color, x, y, z) {
  const mesh = new T.Mesh(
    new T.ConeGeometry(r, h, 5),
    new T.MeshStandardMaterial({ color, flatShading: true }),
  );
  mesh.position.set(x, y, z);
  scene.add(mesh);
  return mesh;
}

box(350, 1, 350, 0x7f916d, 0, -0.6, 0);
box(13, 0.04, 240, 0x707773);
for (let z = -110; z < 115; z += 12) box(0.25, 0.05, 5, 0xc8ccb5, 0, 0.03, z);
box(70, 0.05, 28, 0x9b9e8b, -40, 0.03, 20);
for (let i = 0; i < 32; i += 1) {
  const angle = (i / 32) * Math.PI * 2;
  const radius = 135 + (i % 4) * 12;
  cone(25 + (i % 5) * 5, 42 + (i % 6) * 9, 0x7c8b85, Math.sin(angle) * radius, 18, Math.cos(angle) * radius);
  cone(13, 25, 0xdce4df, Math.sin(angle) * radius, 48 + (i % 6) * 4, Math.cos(angle) * radius);
}
for (let i = 0; i < 110; i += 1) {
  const x = Math.sin(i * 137.5) * 110;
  const z = Math.cos(i * 47.3) * 115;
  // Schiessstand (#2): keine Bäume auf der Anlage
  if (Math.abs(x) < 15 || (x < 0 && z > -5 && z < 50) || istSchiessstandFlaeche(x, z)) continue;
  box(0.5, 3, 0.5, 0x665c48, x, 1, z);
  cone(2.8, 8, 0x3f6251, x, 5, z);
}
for (let i = 0; i < 3; i += 1) {
  box(13, 6, 10, 0xc4bfa7, -28 - i * 18, 3, 20);
  box(14, 0.6, 11, 0x465b58, -28 - i * 18, 6.2, 20);
  for (let j = 0; j < 3; j += 1) box(2, 1.5, 0.1, 0x344b50, -32 - i * 18 + j * 4, 3.5, 25.1);
}
box(0.3, 15, 0.3, 0xd8dcd3, -17, 7, 15);
box(5, 3, 0.1, 0xb83b35, -14.5, 13, 15);
box(2, 0.6, 0.15, 0xffffff, -14.5, 13, 15.1);
box(0.6, 2, 0.15, 0xffffff, -14.5, 13, 15.1);

const pad = new T.Mesh(
  new T.CylinderGeometry(10, 10, 0.15, 40),
  new T.MeshStandardMaterial({ color: 0x4d6665 }),
);
pad.position.set(28, 0.1, 25);
scene.add(pad);
box(1, 0.2, 8, 0xe4e5cf, 25, 0.2, 25);
box(1, 0.2, 8, 0xe4e5cf, 31, 0.2, 25);
box(6, 0.2, 1, 0xe4e5cf, 28, 0.2, 25);

// Schiessstand-Mission (#2): Anlage, Zielscheiben (registerTarget), Ablauf und Anzeige
const schiessstand = initSchiessstand({
  scene,
  camera,
  isPaused: () => isUiOverlayOpen('game-menu'),
});
const tutorial = initTutorial({
  scene,
  camera,
  isPaused: () => isUiOverlayOpen('game-menu'),
}); // Tutorial (#12)
const ausbilderUebung = initAusbilderUebung({
  scene,
  camera,
  anlage: schiessstand.anlage,
  isPaused: () => isUiOverlayOpen('game-menu'),
}); // Ausbilder-Übung (#15)

const player = new T.Group();
scene.add(player);
installE2EHook(() => player.position);
const names = ['Rekrut', 'Ausbilder', 'Geländewagen', 'Helikopter'];
const keys = {};
let role = 0;
let rotor;
let hp = 100;
let score = 0;
let trained = 0;
let recon = false;
let paused = true;
let recruits = [];

function model() {
  player.clear();
  rotor = null;
  const visual = role < 2 ? createInfantryVisual(role) : new T.Group();
  if (role >= 2) visual.name = 'Spieler-Darstellung';
  player.add(visual);
  player.userData.visual = visual;
  if (role === 2) {
    box(2, 1.1, 3.7, 0x4c6346, 0, 1, 0, visual);
    box(1.7, 0.9, 1.8, 0x829992, 0, 1.9, -0.2, visual);
    for (const x of [-1.1, 1.1]) {
      for (const z of [-1.2, 1.2]) box(0.5, 0.85, 0.85, 0x24332d, x, 0.6, z, visual);
    }
  } else if (role > 2) {
    box(2.5, 1.7, 4.5, 0x506657, 0, 1.3, 0, visual);
    box(2, 1.2, 1.4, 0x91bac1, 0, 1.5, -2, visual);
    box(0.5, 0.6, 5, 0x506657, 0, 1.4, 4, visual);
    rotor = box(12, 0.12, 0.3, 0x283c38, 0, 2.5, 0, visual);
    for (const x of [-1.5, 1.5]) box(0.15, 0.15, 5, 0x263c37, x, 0.1, 0, visual);
  }
}

function note(text) {
  document.querySelector('#notice').textContent = text;
}

let combatHud;
let gameMenu;
const cameraController = new InfantryCameraController({
  camera,
  scene,
  canvas: renderer.domElement,
  player,
  isPaused: () => hasOpenUiOverlay(),
  onPauseChange(value) {
    // Ein Overlay hat die Maus freigegeben oder der Lock kommt zu spät zurück.
    // Die Pause hängt dann nicht am Lock, sondern am offenen Overlay.
    if (hasOpenUiOverlay()) {
      if (!value && document.pointerLockElement) document.exitPointerLock();
      return;
    }
    paused = value;
    gameMenu?.handlePointerPause(value);
  },
  onPerspectiveChange(firstPerson) {
    combatHud?.setPerspective(firstPerson);
  },
});

function requestLookLock() {
  if (role >= 2 || hasOpenUiOverlay()) return;
  try {
    const pending = cameraController.lock();
    if (pending && typeof pending.then === 'function') pending.catch(() => {});
  } catch {
    // Headless und SwiftShader lehnen die Mauserfassung ab. Laufen bleibt möglich.
  }
}

on('ui:overlay-open', () => {
  paused = true;
});
on('ui:overlay-close', () => {
  if (hasOpenUiOverlay()) return;
  paused = false;
  requestLookLock();
});

combatHud = createCombatHud();
gameMenu = createGameMenu({
  onResume: () => cameraController.lock(),
  onPausedChange(value) {
    paused = value;
  },
  onSettingsChange(settings) {
    cameraController.setLookSettings(settings);
    const pixelRatios = { niedrig: 1, mittel: 1.5, hoch: 2 };
    renderer.setPixelRatio(Math.min(devicePixelRatio, pixelRatios[settings.graphicsQuality]));
    renderer.shadowMap.enabled = settings.graphicsQuality !== 'niedrig';
  },
  shouldUsePointerLock: () => role < 2 && !hasOpenUiOverlay(),
});

const muzzleFlash = new T.PointLight(0xffc56b, 0, 6);
scene.add(muzzleFlash);

const shooting = new ShootingSystem({
  scene,
  camera,
  getShooterPosition: () => player.position.clone().add(new T.Vector3(0, 1.4, 0)),
  getShooterRole: () => names[role],
  ignoredRoots: [player, camera],
  getMuzzlePosition: () => cameraController.getMuzzleWorldPosition(),
  onFeedback(feedback) {
    combatHud.showShotFeedback(feedback);
  },
});

function choose(nextRole) {
  role = nextRole;
  player.position.y = nextRole === 3 ? 8 : 0;
  model();
  cameraController.setEnabled(role < 2);
  combatHud.setInfantryEnabled(role < 2);
  gameMenu.setRole(nextRole);
  document.querySelectorAll('nav button').forEach((button, index) => {
    button.classList.toggle('active', index === nextRole);
  });
  document.querySelector('#role').textContent = names[nextRole];
  document.querySelector('#mission').textContent = [
    'Melde dich am Schiessstand und triff die Zielscheiben',
    'Leite die Schiessübung: Stellung beziehen, Feuer frei, auswerten',
    'Erkunde das Tal und den Nordpass',
    'Überfliege die goldene Aufklärungszone',
  ][nextRole];
  note([
    'Klick aktiviert den Mausblick. RMT zielt, LMT feuert, V wechselt die Perspektive.',
    'Z Stellung beziehen, F Feuer frei, X Feuer einstellen. Start im Hauptmenü unter «Ausbilder-Übung».',
    'W/S fährt, A/D lenkt.',
    'W/S fliegt, A/D lenkt, R/F ändert die Flughöhe.',
  ][nextRole]);
}

on('ui:mission-start', (payload) => {
  if (payload?.missionId === AUSBILDER_ID && role !== 1) choose(1);
});

names.forEach((name, index) => {
  const button = document.createElement('button');
  button.textContent = `0${index + 1}   ${name}`;
  button.onclick = () => choose(index);
  document.querySelector('#roles').append(button);
});

const zone = new T.Mesh(
  new T.TorusGeometry(12, 0.3, 8, 48),
  new T.MeshBasicMaterial({ color: 0xe9d58b }),
);
zone.rotation.x = Math.PI / 2;
zone.position.set(35, 0.5, -65);
scene.add(zone);

function reset() {
  clearTargets();
  recruits.forEach((object) => scene.remove(object));
  recruits = [];
  hp = 100;
  score = 0;
  trained = 0;
  recon = false;
  player.position.set(0, 0, 35);
  cameraController.yaw = 0;
  cameraController.pitch = 0;

  // Schiessstand (#2): Zielscheiben schiessstand-ziel-1 … 5 neu registrieren, Übung zurücksetzen
  schiessstand.reset();
  tutorial.reset(); // Tutorial (#12): laufendes Tutorial gilt als abgebrochen
  ausbilderUebung.reset(); // Ausbilder-Übung (#15)
  for (let i = 0; i < 4; i += 1) {
    const recruit = box(0.8, 1.8, 0.8, 0x728851, -14 - i * 3, 0.9, 4);
    recruit.userData.done = false;
    recruits.push(recruit);
  }
  choose(0);
  note('Klicke ins Bild für den Mausblick. RMT zielt, LMT feuert, V wechselt die Perspektive.');
}

document.querySelector('#reset').onclick = reset;
reset();

addEventListener('keydown', (event) => {
  if (['Space', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
  if (paused) return;
  keys[event.code] = true;
  if (event.code.startsWith('Digit') && +event.key >= 1 && +event.key <= 4) choose(+event.key - 1);
  if (event.code === 'KeyE' && role === 1 && hp > 0 && !ausbilderUebung.aktiv()) {
    const recruit = recruits.find(
      (candidate) => !candidate.userData.done && candidate.position.distanceTo(player.position) < 10,
    );
    if (recruit) {
      recruit.userData.done = true;
      recruit.material.color.setHex(0xc8e29f);
      trained += 1;
      score += 25;
      note(`Rekrut ausgebildet! ${trained}/4 abgeschlossen.`);
    } else {
      note('Gehe näher an die Rekruten vor der Kaserne.');
    }
  }
});
addEventListener('keyup', (event) => { keys[event.code] = false; });
addEventListener('blur', () => Object.keys(keys).forEach((key) => { keys[key] = false; }));

renderer.domElement.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || role >= 2 || paused || document.pointerLockElement !== renderer.domElement) return;
  const shotId = shooting.fire();
  if (!shotId) return;
  cameraController.kick();
  muzzleFlash.position.copy(cameraController.getMuzzleWorldPosition());
  muzzleFlash.intensity = 6;
  setTimeout(() => { muzzleFlash.intensity = 0; }, 45);
});

let previous = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - previous) / 1000, 0.05);
  previous = now;

  if (!paused && hp > 0) {
    const speed = [10, 10, 25, 32][role];
    const forward = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
    const sideways = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    if (role < 2) {
      const direction = cameraController.getForward();
      const right = new T.Vector3(-direction.z, 0, direction.x);
      player.position.addScaledVector(direction, forward * speed * dt);
      player.position.addScaledVector(right, sideways * speed * dt);
    } else {
      player.rotation.y += ((keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0)) * dt * 1.8;
      player.translateZ(-forward * speed * dt);
    }
    player.position.x = T.MathUtils.clamp(player.position.x, -110, 110);
    player.position.z = T.MathUtils.clamp(player.position.z, -110, 110);

    if (role === 3) {
      player.position.y = T.MathUtils.clamp(
        player.position.y + ((keys.KeyR ? 1 : 0) - (keys.KeyF ? 1 : 0)) * dt * 12,
        4,
        55,
      );
      rotor.rotation.y += dt * 35;
      if (!recon && Math.hypot(player.position.x - 35, player.position.z + 65) < 14 && player.position.y > 12) {
        recon = true;
        score += 100;
        note('Aufklärung abgeschlossen! +100 Punkte');
      }
    }
  }

  if (role < 2) {
    cameraController.update(dt);
    combatHud.setAiming(cameraController.aiming);
  } else {
    const offset = new T.Vector3(0, role === 3 ? 10 : 7, role === 3 ? 23 : 15)
      .applyQuaternion(player.quaternion);
    camera.position.lerp(player.position.clone().add(offset), 1 - Math.exp(-dt * 5));
    camera.lookAt(player.position.clone().add(new T.Vector3(0, 2, 0)));
  }

  document.querySelector('#health').textContent = `${Math.ceil(hp)} %`;
  document.querySelector('#altitude').textContent = `${Math.round(player.position.y)} m`;
  document.querySelector('#score').textContent = score;
  document.querySelector('#progress').textContent = `Ausbildung ${trained}/4 · Aufklärung ${recon ? '✓' : 'offen'}`;
  schiessstand.update(dt, player.position, names[role]); // Schiessstand (#2)
  tutorial.update(dt, player.position, names[role]); // Tutorial (#12)
  ausbilderUebung.update(dt, player.position, names[role]); // Ausbilder-Übung (#15)
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
