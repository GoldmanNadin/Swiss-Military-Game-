// ⚠ PLATZHALTER – wird durch die Treffererkennung von GPT (Issue #3) ersetzt.
//
// Nur damit die Schiessstand-Mission vor dem Merge von #3 spielbar und testbar ist.
// Sendet hit:confirmed / shot:missed nach der in #1 vorgeschlagenen Schnittstelle:
// Klick in die Spielwelt → Raycast von der Kamera durch den Mauszeiger gegen die Anlage
// (das erste getroffene Mesh zählt; Mauer, Wände usw. blockieren).
// Schaltet sich selbst ab, sobald ein Ereignis mit fremder shotId eintrifft.
import * as T from 'three';
import { emit, on } from '../core/events.js';
import { zielAusObjekt } from './zielregister.js';

const PRAEFIX = 'platzhalter-';
const INFANTERIE = new Set(['Rekrut', 'Ausbilder']);

/**
 * @param {object} o
 * @param {T.Camera} o.camera
 * @param {HTMLElement} o.domElement
 * @param {T.Object3D[]} o.pruefObjekte Objekte, gegen die geprüft wird (Ziele und Hindernisse)
 * @param {() => { rolle: string, position: T.Vector3 }} o.schuetze
 */
export function startePlatzhalterTrefferquelle({ camera, domElement, pruefObjekte, schuetze }) {
  const raycaster = new T.Raycaster();
  const ndc = new T.Vector2();
  let zaehler = 0;
  let letzterSchuss = 0;
  let aktiv = true;

  function abschalten(grund) {
    if (!aktiv) return;
    aktiv = false;
    domElement.removeEventListener('pointerdown', schuss);
    console.info(`[Alpenwacht] Platzhalter-Trefferquelle abgeschaltet: ${grund}`);
  }

  function schuss(e) {
    if (!aktiv || e.button !== 0) return;
    const s = schuetze();
    if (!INFANTERIE.has(s.rolle)) return;
    const jetzt = performance.now();
    if (jetzt - letzterSchuss < 250) return;
    letzterSchuss = jetzt;
    const r = domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const shotId = `${PRAEFIX}${++zaehler}`;
    const erster = raycaster.intersectObjects(pruefObjekte, true)[0];
    const ziel = erster ? zielAusObjekt(erster.object) : null;
    if (ziel) {
      const p = erster.point;
      emit('hit:confirmed', {
        shotId,
        targetId: ziel.targetId,
        shooterRole: s.rolle,
        zone: ziel.zone,
        hitPoint: { x: p.x, y: p.y, z: p.z },
        distance: Math.round(Math.hypot(p.x - s.position.x, p.y - s.position.y - 1.5, p.z - s.position.z) * 100) / 100,
        timestamp: jetzt,
      });
    } else {
      emit('shot:missed', { shotId, shooterRole: s.rolle, timestamp: jetzt });
    }
  }

  const fremd = (payload) => {
    if (!String(payload?.shotId ?? '').startsWith(PRAEFIX)) abschalten('echte Treffererkennung aktiv');
  };
  on('hit:confirmed', fremd);
  on('shot:missed', fremd);
  domElement.addEventListener('pointerdown', schuss);
  return {
    abschalten: () => abschalten('manuell'),
    get aktiv() {
      return aktiv;
    },
  };
}
