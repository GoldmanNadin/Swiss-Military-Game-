// Alpenwacht – Unterscheidung und Trefferreaktion (Konzept 08, Issue #24).
// Reine Zustandsmaschine ohne Three.js und DOM. Die Integration hört auf
// hit:confirmed und shot:missed und setzt daraus die sichtbare Pose.
// Kein Blut: ein Klappziel fällt, eine Figur geht in Deckung oder auf «getroffen».

export const KATEGORIE = Object.freeze({
  TRAINING: 'training',
  VERBUENDETER: 'verbündet',
  GEGNER: 'gegner',
});

export const REAKTION = Object.freeze({
  BEREIT: 'bereit',
  GEFALLEN: 'gefallen',
  DECKUNG: 'deckung',
  GETROFFEN: 'getroffen',
});

const PROFILE = Object.freeze({
  [KATEGORIE.TRAINING]: Object.freeze({
    kategorie: KATEGORIE.TRAINING,
    darstellung: 'klappziel',
    markierung: 'scheibe',
    bewegung: 'starr',
    reaktion: REAKTION.GEFALLEN,
    meldung: 'Klappziel gefallen.',
  }),
  [KATEGORIE.VERBUENDETER]: Object.freeze({
    kategorie: KATEGORIE.VERBUENDETER,
    darstellung: 'figur',
    markierung: 'armband',
    bewegung: 'ruhe',
    reaktion: REAKTION.DECKUNG,
    meldung: 'Eigenes Feuer. Der Verbündete geht in Deckung.',
  }),
  [KATEGORIE.GEGNER]: Object.freeze({
    kategorie: KATEGORIE.GEGNER,
    darstellung: 'figur',
    markierung: 'keine',
    bewegung: 'patrouille',
    reaktion: REAKTION.GETROFFEN,
    meldung: 'Gegner getroffen und geht in Deckung.',
  }),
});

/** Sichtbare Pose zur Reaktion. Neigung und Klappe sind Bogenmass, ohne Blut. */
export function sichtbarePose(zustand) {
  if (zustand === REAKTION.GEFALLEN) return { neigung: 0, klappe: 1.35, lampe: 'gefallen' };
  if (zustand === REAKTION.DECKUNG) return { neigung: 0.95, klappe: 0, lampe: 'deckung' };
  if (zustand === REAKTION.GETROFFEN) return { neigung: 0.95, klappe: 0, lampe: 'getroffen' };
  return { neigung: 0, klappe: 0, lampe: 'bereit' };
}

export function profil(kategorie) {
  const eintrag = PROFILE[kategorie];
  if (!eintrag) throw new TypeError(`Unbekannte Kategorie: ${kategorie}`);
  return eintrag;
}

/**
 * @param {{ id: string, kategorie: string }[]} eintraege
 */
export function createReaktionsliste(eintraege) {
  const nachId = new Map(eintraege.map((eintrag) => [eintrag.id, eintrag]));
  const zustand = new Map(eintraege.map((eintrag) => [eintrag.id, REAKTION.BEREIT]));
  const bekannte = new Set();

  function treffer(payload) {
    const eintrag = nachId.get(payload?.targetId);
    if (!eintrag) return { ok: false, grund: 'fremd' };
    if (!payload?.shotId || bekannte.has(payload.shotId)) return { ok: false, grund: 'duplikat' };
    bekannte.add(payload.shotId);
    const aktuell = zustand.get(eintrag.id);
    if (aktuell !== REAKTION.BEREIT) return { ok: false, grund: 'bereits', zustand: aktuell, kategorie: eintrag.kategorie };
    const ziel = profil(eintrag.kategorie);
    zustand.set(eintrag.id, ziel.reaktion);
    return {
      ok: true,
      id: eintrag.id,
      kategorie: eintrag.kategorie,
      zustand: ziel.reaktion,
      meldung: ziel.meldung,
      pose: sichtbarePose(ziel.reaktion),
    };
  }

  function fehlschuss() {
    return { ok: false, grund: 'fehlschuss' };
  }

  function reset() {
    bekannte.clear();
    for (const id of zustand.keys()) zustand.set(id, REAKTION.BEREIT);
  }

  return {
    treffer,
    fehlschuss,
    reset,
    zustand: (id) => zustand.get(id) ?? null,
    kategorie: (id) => nachId.get(id)?.kategorie ?? null,
  };
}
