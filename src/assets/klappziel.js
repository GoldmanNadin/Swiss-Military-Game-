// Alpenwacht – Klappziel für das Training (Konzept 08).
// Erkennbare Scheibe, kein Klotz. Ein Treffer kippt sie nach vorn. Die Scheibe
// der Wertungsbahnen bleibt davon unberührt und steht weiter fest.
import * as T from 'three';

const SCHEIBE = 0xe7e1d2;
const RING = 0x262a29;
const HOLZ = 0x7a6447;

function ring(parent, radius, farbe) {
  const flaeche = new T.Mesh(
    new T.CircleGeometry(radius, 28),
    new T.MeshStandardMaterial({ color: farbe, roughness: 0.75, side: T.DoubleSide }),
  );
  flaeche.position.z = 0.02;
  parent.add(flaeche);
  return flaeche;
}

/**
 * @param {{ id: string }} o
 */
export function createKlappziel({ id }) {
  const root = new T.Group();
  root.name = `Klappziel ${id}`;

  const holz = new T.MeshStandardMaterial({ color: HOLZ, roughness: 0.9 });
  for (const x of [-0.34, 0.34]) {
    const pfosten = new T.Mesh(new T.BoxGeometry(0.06, 1.15, 0.06), holz);
    pfosten.position.set(x, 0.57, -0.04);
    pfosten.castShadow = true;
    root.add(pfosten);
  }

  const scharnier = new T.Group();
  scharnier.position.y = 1.02;
  root.add(scharnier);

  const platte = new T.Group();
  platte.name = 'Scheibe';
  platte.position.y = 0.4;
  scharnier.add(platte);
  const brett = new T.Mesh(
    new T.CircleGeometry(0.46, 28),
    new T.MeshStandardMaterial({ color: SCHEIBE, roughness: 0.8, side: T.DoubleSide }),
  );
  brett.castShadow = true;
  platte.add(brett);
  ring(platte, 0.24, RING);
  ring(platte, 0.09, SCHEIBE);

  let ziel = 0;
  return {
    id,
    root,
    trefferObjekt: platte,
    setKlappe(wert) {
      ziel = wert;
    },
    get klappe() {
      return scharnier.rotation.x;
    },
    update(dt) {
      scharnier.rotation.x += (ziel - scharnier.rotation.x) * (1 - Math.exp(-dt * 8));
    },
    reset() {
      ziel = 0;
      scharnier.rotation.x = 0;
    },
  };
}
