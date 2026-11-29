// Alpenwacht – Tutorial «Grundausbildung Rekrut» (Issue #12): reine Schrittfolge ohne Three.js und DOM.
// Die Integration (tutorial.js) erkennt Eingaben und meldet sie als Aktionen.

export const TUTORIAL_ID = 'tutorial';

export const T_ZUSTAND = Object.freeze({
  INAKTIV: 'inaktiv',
  BRIEFING: 'briefing',
  SCHRITTE: 'schritte',
  ABGESCHLOSSEN: 'abgeschlossen',
});

export const SCHRITTE = Object.freeze([
  { id: 'bewegen', taste: 'W A S D', titel: 'Bewegen', hinweis: 'Laufe ein paar Schritte mit W, A, S und D.' },
  { id: 'umschauen', taste: 'Klick + Maus', titel: 'Umschauen', hinweis: 'Klicke ins Bild und schaue dich mit der Maus um.' },
  { id: 'zielen', taste: 'Rechte Maustaste', titel: 'Zielen', hinweis: 'Halte die rechte Maustaste gedrückt, um zu zielen.' },
  { id: 'schiessen', taste: 'Linke Maustaste', titel: 'Schiessen', hinweis: 'Gib mit der linken Maustaste einen Schuss ab – am besten Richtung Kugelfang.' },
  { id: 'perspektive', taste: 'V', titel: 'Perspektive', hinweis: 'Drücke V, um zwischen Ego- und Schulteransicht zu wechseln.' },
  { id: 'pause', taste: 'Esc', titel: 'Pause', hinweis: 'Drücke Esc für die Pause und setze danach mit «Weiter» fort.' },
  { id: 'schiessstand', taste: 'Markierung', titel: 'Zum Schiessstand', hinweis: 'Folge der gelben Markierung zum Ausbilder am Schiessstand.' },
]);

export const BRIEFING = Object.freeze({
  titel: 'Grundausbildung: Erste Schritte',
  text:
    'Willkommen in der Rekrutenschule. In sieben kurzen Schritten lernst du Bewegen, Umschauen, Zielen, ' +
    'Schiessen, Perspektivwechsel und Pause. Danach führt dich die Markierung zum Schiessstand, ' +
    'wo dich der Ausbilder für die erste Schiessübung erwartet.',
});

/**
 * @param {{ onChange?: (z: object) => void, jetzt?: () => number }} [o]
 */
export function createTutorialLogik({ onChange = () => {}, jetzt = () => Date.now() } = {}) {
  let zustand = T_ZUSTAND.INAKTIV;
  let index = 0;
  let startzeit = null;
  let dauer = null;

  function snapshot() {
    return {
      zustand,
      index,
      schritt: zustand === T_ZUSTAND.SCHRITTE ? SCHRITTE[index] : null,
      erledigt: zustand === T_ZUSTAND.ABGESCHLOSSEN ? SCHRITTE.length : zustand === T_ZUSTAND.SCHRITTE ? index : 0,
      gesamt: SCHRITTE.length,
      laeuft: zustand === T_ZUSTAND.BRIEFING || zustand === T_ZUSTAND.SCHRITTE,
      dauerSekunden: dauer,
    };
  }
  const geaendert = () => onChange(snapshot());

  function start() {
    zustand = T_ZUSTAND.BRIEFING;
    index = 0;
    startzeit = jetzt();
    dauer = null;
    geaendert();
  }

  function briefingBestaetigen() {
    if (zustand !== T_ZUSTAND.BRIEFING) return false;
    zustand = T_ZUSTAND.SCHRITTE;
    geaendert();
    return true;
  }

  /** Meldet eine ausgeführte Aktion. Nur die Aktion des aktuellen Schritts zählt. */
  function melde(aktion) {
    if (zustand !== T_ZUSTAND.SCHRITTE || SCHRITTE[index].id !== aktion) return false;
    index++;
    if (index >= SCHRITTE.length) {
      zustand = T_ZUSTAND.ABGESCHLOSSEN;
      dauer = Math.round((jetzt() - startzeit) / 1000);
    }
    geaendert();
    return true;
  }

  /** Setzt auf inaktiv zurück. Liefert true, wenn dabei ein laufendes Tutorial abgebrochen wurde. */
  function abbrechen() {
    const lief = snapshot().laeuft;
    zustand = T_ZUSTAND.INAKTIV;
    index = 0;
    startzeit = null;
    dauer = null;
    geaendert();
    return lief;
  }

  return {
    start,
    briefingBestaetigen,
    melde,
    abbrechen,
    get zustand() {
      return snapshot();
    },
  };
}
