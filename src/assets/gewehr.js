// Alpenwacht – Sturmgewehr-Modell (Stgw-90-ähnlich), eigene Low-/Mid-Poly-Geometrie, ohne Markenlogos.
//
// Koordinaten (Meter): Lauf zeigt nach −Z, oben ist +Y, Schaft nach +Z.
// Ursprung: Seelenachse über dem Pistolengriff (Haltepunkt der Schusshand).
// Gesamtlänge ca. 1,0 m (Schaft ausgeklappt). Ankerpunkte für Kamera/Hände in `userData.anker`.
import * as T from 'three';

let materialien;
function mat() {
  if (materialien) return materialien;
  materialien = {
    gehaeuse: new T.MeshStandardMaterial({ color: 0x2b2e29, roughness: 0.55, metalness: 0.45 }),
    kunststoff: new T.MeshStandardMaterial({ color: 0x3a4034, roughness: 0.8, metalness: 0.05 }),
    lauf: new T.MeshStandardMaterial({ color: 0x1c1e1d, roughness: 0.4, metalness: 0.7 }),
    schlitz: new T.MeshStandardMaterial({ color: 0x151714, roughness: 0.9 }),
    magazin: new T.MeshStandardMaterial({
      color: 0xc0822f,
      roughness: 0.35,
      metalness: 0,
      transparent: true,
      opacity: 0.82,
    }),
  };
  return materialien;
}

function teil(parent, geo, material, x, y, z) {
  const m = new T.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}

/** Quader entlang der Z-Achse von z0 bis z1. */
function laengsquader(parent, material, breite, hoehe, z0, z1, y = 0, x = 0) {
  return teil(parent, new T.BoxGeometry(breite, hoehe, Math.abs(z1 - z0)), material, x, y, (z0 + z1) / 2);
}

/** Zylinder entlang der Z-Achse von z0 bis z1. */
function laengsrohr(parent, material, radius, z0, z1, y = 0, x = 0, segmente = 12) {
  const m = teil(parent, new T.CylinderGeometry(radius, radius, Math.abs(z1 - z0), segmente), material, x, y, (z0 + z1) / 2);
  m.rotation.x = Math.PI / 2;
  return m;
}

/** Dünne Strebe zwischen zwei Punkten in der YZ-Ebene. */
function strebe(parent, material, breite, dicke, a, b) {
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  const len = Math.hypot(dy, dz);
  const m = teil(parent, new T.BoxGeometry(breite, dicke, len), material, 0, (a.y + b.y) / 2, (a.z + b.z) / 2);
  m.rotation.x = -Math.atan2(dy, dz);
  return m;
}

export function createRifleModel() {
  const M = mat();
  const g = new T.Group();
  g.name = 'Sturmgewehr';

  // Mündungsfeuerdämpfer und Lauf
  laengsrohr(g, M.lauf, 0.012, -0.75, -0.69, 0, 0, 10);
  laengsrohr(g, M.lauf, 0.0095, -0.7, -0.5, 0);

  // Gasblock mit Korn und seitlichen Schutzohren
  laengsquader(g, M.gehaeuse, 0.03, 0.04, -0.61, -0.575, 0.005);
  laengsquader(g, M.gehaeuse, 0.004, 0.035, -0.6, -0.59, 0.042);
  for (const x of [-0.012, 0.012]) laengsquader(g, M.gehaeuse, 0.004, 0.04, -0.605, -0.585, 0.04, x);
  laengsrohr(g, M.gehaeuse, 0.008, -0.575, -0.54, 0.028);

  // Handschutz mit Kühlschlitzen
  laengsquader(g, M.kunststoff, 0.054, 0.066, -0.57, -0.22, -0.012);
  for (let i = 0; i < 5; i++) {
    const z0 = -0.53 + i * 0.058;
    for (const x of [-0.0275, 0.0275]) laengsquader(g, M.schlitz, 0.002, 0.012, z0, z0 + 0.036, 0.006, x);
  }
  // Eingeklapptes Zweibein unter dem Handschutz
  for (const x of [-0.013, 0.013]) laengsrohr(g, M.lauf, 0.004, -0.58, -0.27, -0.05, x, 6);

  // Gehäuse und Diopter
  laengsquader(g, M.gehaeuse, 0.046, 0.066, -0.22, 0.03, 0);
  laengsquader(g, M.gehaeuse, 0.03, 0.012, -0.2, 0.0, 0.039);
  const diopter = teil(g, new T.CylinderGeometry(0.016, 0.016, 0.03, 12), M.gehaeuse, 0, 0.052, -0.005);
  diopter.rotation.z = Math.PI / 2;
  // Spannhebel rechts, Sicherungshebel links
  laengsrohr(g, M.gehaeuse, 0.006, -0.1, -0.07, 0.012, 0.032, 8).rotation.set(0, 0, Math.PI / 2);
  laengsquader(g, M.gehaeuse, 0.006, 0.01, -0.03, -0.005, -0.02, -0.025);

  // Magazinschacht und transparentes, leicht gebogenes Magazin
  laengsquader(g, M.gehaeuse, 0.044, 0.02, -0.205, -0.115, -0.043);
  const magazin = new T.Group();
  magazin.position.set(0, -0.05, -0.16);
  magazin.rotation.x = 0.16;
  g.add(magazin);
  teil(magazin, new T.BoxGeometry(0.03, 0.17, 0.075), M.magazin, 0, -0.085, 0);
  teil(magazin, new T.BoxGeometry(0.034, 0.012, 0.08), M.kunststoff, 0, -0.172, 0);

  // Abzugsbügel und Abzug
  laengsquader(g, M.gehaeuse, 0.012, 0.006, -0.1, -0.015, -0.088);
  laengsquader(g, M.gehaeuse, 0.012, 0.05, -0.105, -0.095, -0.06);
  strebe(g, M.gehaeuse, 0.005, 0.006, { y: -0.035, z: -0.058 }, { y: -0.07, z: -0.064 });

  // Pistolengriff, nach hinten geneigt
  const griff = new T.Group();
  griff.position.set(0, -0.035, 0.0);
  griff.rotation.x = -0.38;
  g.add(griff);
  teil(griff, new T.BoxGeometry(0.034, 0.12, 0.048), M.kunststoff, 0, -0.06, 0.01);

  // Klappschaft als offenes Skelett
  const schaftOben = { y: 0.0, z: 0.03 };
  const schaftHinten = { y: 0.005, z: 0.24 };
  const kolbenUnten = { y: -0.115, z: 0.25 };
  const schaftUnten = { y: -0.03, z: 0.04 };
  strebe(g, M.kunststoff, 0.03, 0.026, schaftOben, schaftHinten);
  strebe(g, M.kunststoff, 0.026, 0.022, schaftUnten, kolbenUnten);
  laengsquader(g, M.kunststoff, 0.042, 0.15, 0.235, 0.262, -0.048);
  laengsquader(g, M.schlitz, 0.044, 0.135, 0.258, 0.264, -0.048);

  g.userData.anker = {
    muendung: new T.Vector3(0, 0, -0.75),
    korn: new T.Vector3(0, 0.06, -0.595),
    diopter: new T.Vector3(0, 0.052, -0.005),
    schusshand: new T.Vector3(0, -0.07, 0.02),
    stuetzhand: new T.Vector3(0, -0.03, -0.38),
    kolben: new T.Vector3(0, -0.04, 0.262),
  };
  g.userData.laenge = 1.012;
  return g;
}
