import * as T from 'three';

function box(parent, w, h, d, color, x, y, z) {
  const mesh = new T.Mesh(
    new T.BoxGeometry(w, h, d),
    new T.MeshStandardMaterial({ color, roughness: 0.88 }),
  );
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function createFahrzeugMesh() {
  const visual = new T.Group();
  visual.name = 'Gelaendewagen';
  box(visual, 2, 1.1, 3.7, 0x4c6346, 0, 1, 0);
  box(visual, 1.7, 0.9, 1.8, 0x829992, 0, 1.9, -0.2);
  for (const x of [-1.1, 1.1]) {
    for (const z of [-1.2, 1.2]) box(visual, 0.5, 0.85, 0.85, 0x24332d, x, 0.6, z);
  }
  return visual;
}

export function createHelikopterMesh() {
  const visual = new T.Group();
  visual.name = 'Helikopter';
  box(visual, 2.5, 1.7, 4.5, 0x506657, 0, 1.3, 0);
  box(visual, 2, 1.2, 1.4, 0x91bac1, 0, 1.5, -2);
  box(visual, 0.5, 0.6, 5, 0x506657, 0, 1.4, 4);
  const rotor = box(visual, 12, 0.12, 0.3, 0x283c38, 0, 2.5, 0);
  for (const x of [-1.5, 1.5]) box(visual, 0.15, 0.15, 5, 0x263c37, x, 0.1, 0);
  visual.userData.rotor = rotor;
  return visual;
}
