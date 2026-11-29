// Alpenwacht – Tutorial-Anzeige: Briefing, aktueller Schritt mit Taste, Fortschritt und Abschluss.
import './tutorial.css';
import { SCHRITTE, BRIEFING, T_ZUSTAND } from './tutorial-logik.js';
import { closeUiOverlay, openUiOverlay } from '../ui/overlay.js';

const OVERLAY_ID = 'tutorial-briefing';

function el(tag, klasse, text) {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (text !== undefined) e.textContent = text;
  return e;
}

/**
 * @param {{ onBeginnen: () => void, onUeberspringen: () => void }} aktionen
 */
export function createTutorialPanel({ onBeginnen, onUeberspringen }) {
  const karte = el('section', 'tu-karte');
  karte.id = 'mission-tutorial';
  karte.setAttribute('aria-live', 'polite');
  karte.hidden = true;

  const kopf = el('label', '', 'TUTORIAL · GRUNDAUSBILDUNG');
  const titel = el('h2');
  const fortschritt = el('ol', 'tu-fortschritt');
  const punkte = SCHRITTE.map((s) => {
    const li = fortschritt.appendChild(el('li'));
    li.title = s.titel;
    return li;
  });
  const text = el('p', 'tu-text');
  const taste = el('kbd', 'tu-taste');
  const aktionen = el('div', 'tu-aktionen');
  const beginnen = el('button', '', 'Tutorial beginnen (Enter)');
  const ueberspringen = el('button', 'tu-leise', 'Überspringen');
  beginnen.addEventListener('click', onBeginnen);
  ueberspringen.addEventListener('click', onUeberspringen);
  aktionen.append(beginnen, ueberspringen);
  karte.append(kopf, titel, fortschritt, taste, text, aktionen);
  document.body.append(karte);

  let ausblenden = null;
  let briefingOffen = false;

  function setBriefingOffen(offen) {
    if (offen === briefingOffen) return;
    briefingOffen = offen;
    if (offen) openUiOverlay(OVERLAY_ID);
    else closeUiOverlay(OVERLAY_ID);
  }

  function render(z, { warnung = '' } = {}) {
    clearTimeout(ausblenden);
    karte.hidden = z.zustand === T_ZUSTAND.INAKTIV;
    setBriefingOffen(z.zustand === T_ZUSTAND.BRIEFING);
    karte.dataset.zustand = z.zustand;
    punkte.forEach((li, i) => {
      li.className = i < z.erledigt ? 'erledigt' : i === z.erledigt && z.schritt ? 'aktiv' : '';
    });
    fortschritt.hidden = z.zustand === T_ZUSTAND.BRIEFING;
    beginnen.hidden = z.zustand !== T_ZUSTAND.BRIEFING;
    ueberspringen.hidden = !z.laeuft;
    taste.hidden = !z.schritt;

    if (z.zustand === T_ZUSTAND.BRIEFING) {
      titel.textContent = BRIEFING.titel;
      text.textContent = BRIEFING.text;
    } else if (z.schritt) {
      titel.textContent = `Schritt ${z.index + 1}/${z.gesamt}: ${z.schritt.titel}`;
      taste.textContent = z.schritt.taste;
      text.textContent = warnung || z.schritt.hinweis;
    } else if (z.zustand === T_ZUSTAND.ABGESCHLOSSEN) {
      titel.textContent = 'Tutorial abgeschlossen';
      text.textContent = 'Gut gemacht! Drücke E beim Ausbilder, um die Schiessübung zu beginnen.';
      ausblenden = setTimeout(() => (karte.hidden = true), 10000);
    }
  }

  return { render, element: karte };
}
