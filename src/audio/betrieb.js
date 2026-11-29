// Alpenwacht – welche Klänge zu welchem Zustand gehören (Konzept 09).
// Reine Funktionen, ohne AudioContext. Die Lautstärke selbst bleibt am Master.

export const SCHRITT_ABSTAND = 0.42;

/** Scheibe bleibt der helle Ping, das Klappziel ein dumpfer Schlag, Figuren ein kurzer Aufprall. */
export function klangFuerTreffer(targetId) {
  if (typeof targetId !== 'string') return 'hit';
  if (targetId.startsWith('training-klappziel')) return 'klappziel';
  if (targetId.startsWith('kaserne-') || targetId.startsWith('pass-gegner')) return 'figur';
  return 'hit';
}

export function typAusModus(modus) {
  if (modus === 'fahrzeug' || modus === 'helikopter') return modus;
  return null;
}

/**
 * Motor und Rotor folgen dem Betrieb. Leerlauf ist leiser und tiefer als Fahrt oder Flug.
 * `pausiert` schaltet beide aus, ohne den gespeicherten Master zu ändern.
 */
export function antriebPegel({ typ = null, tempo = 0, hoehe = 0, pausiert = false } = {}) {
  const still = { motor: 0, motorRate: 1, rotor: 0, rotorRate: 1 };
  if (pausiert) return still;
  const gas = Math.min(1, Math.max(0, Number(tempo) || 0));
  if (typ === 'fahrzeug') {
    return { motor: 0.045 + gas * 0.11, motorRate: 0.8 + gas * 0.75, rotor: 0, rotorRate: 1 };
  }
  if (typ === 'helikopter') {
    const flug = Number(hoehe) > 2 ? 1 : 0;
    const last = Math.max(gas, flug * 0.7);
    return { motor: 0, motorRate: 1, rotor: 0.05 + last * 0.13, rotorRate: 0.65 + last * 0.95 };
  }
  return still;
}

/** Ein Schritt pro Intervall, nur zu Fuss und nur in Bewegung. */
export function schrittTakt(rest, dt, tempo, modus) {
  if (modus !== 'fuss' || !(Number(tempo) > 0.2)) return { rest: SCHRITT_ABSTAND, faellig: false };
  const neu = rest - Math.max(0, Number(dt) || 0);
  if (neu > 0) return { rest: neu, faellig: false };
  return { rest: SCHRITT_ABSTAND, faellig: true };
}
