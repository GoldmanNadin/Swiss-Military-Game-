// Darstellung der Infanterie: Claudes Soldatenfigur, Blick in Spielrichtung (−Z).
// `createSoldatFigur` schaut nach +Z. Eine Spiegelung an Z dreht den Blick nach vorn
// und lässt die rechte Seite (Gewehr) auf +X, also rechts aus der Ego-Sicht.
import * as T from 'three';
import { createSoldatFigur } from '../assets/figur.js';

function mitBeidseitigenMaterialien(wurzel) {
  wurzel.traverse((objekt) => {
    if (!objekt.isMesh) return;
    const liste = Array.isArray(objekt.material) ? objekt.material : [objekt.material];
    const kopien = liste.map((material) => {
      const kopie = material.clone();
      // Die negative Z-Skalierung kehrt die Seiten. Beidseitig bleibt die Figur beleuchtet.
      kopie.side = T.DoubleSide;
      return kopie;
    });
    objekt.material = Array.isArray(objekt.material) ? kopien : kopien[0];
  });
}

/**
 * Zwei Haltungen derselben Figur. Der Ursprung liegt zwischen den Füssen.
 * `userData.haltungen` enthält `stehen` und `anschlag`.
 */
export function createInfantryVisual(role = 0) {
  const visual = new T.Group();
  visual.name = 'Spieler-Darstellung';
  const kopf = role === 1 ? 'barett' : 'helm';
  const grund = { kopf, ausruestung: 'gewehr', gehoerschutz: true };
  const stehen = createSoldatFigur({ ...grund, haltung: 'stehen' });
  const anschlag = createSoldatFigur({ ...grund, haltung: 'anschlag' });
  stehen.name = 'Haltung-stehen';
  anschlag.name = 'Haltung-anschlag';

  for (const figur of [stehen, anschlag]) {
    figur.scale.z = -1;
    mitBeidseitigenMaterialien(figur);
    visual.add(figur);
  }
  anschlag.visible = false;
  visual.userData.haltungen = { stehen, anschlag };
  return visual;
}
