// Alpenwacht – Ausbildungsübersicht und Dialoge der Ausbilder-Übung.
// Briefing und Auswertung sind Overlays, damit die Maus bedienbar bleibt (docs/ui-schnittstelle.md).
import './ausbilder-uebung.css';
import { BRIEFING, BESTEHEN, TASTEN, ZUSTAND, DURCHGAENGE } from './ausbilder-uebung-logik.js';
import { closeUiOverlay, openUiOverlay } from '../ui/overlay.js';

const OVERLAY_ID = 'ausbilder-dialog';
const SCHRITTE = ['Einweisung', 'Dg 1', 'Dg 2', 'Dg 3', 'Auswertung'];

function el(tag, klasse, text) {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (text !== undefined) e.textContent = text;
  return e;
}

function prozent(quote) {
  return `${Math.round(quote * 100)} %`;
}

function schrittIndex(z) {
  if (z.zustand === ZUSTAND.BRIEFING || z.zustand === ZUSTAND.INAKTIV) return 0;
  if (z.zustand === ZUSTAND.AUSWERTUNG) return 4;
  return 1 + z.durchgangIndex;
}

/**
 * @param {{ onVerstanden: () => void, onWiederholen: () => void }} aktionen
 */
export function createAusbilderPanel({ onVerstanden, onWiederholen }) {
  const karte = el('section', 'au-karte');
  karte.id = 'mission-ausbilder';
  karte.hidden = true;
  karte.setAttribute('aria-live', 'polite');
  karte.append(el('label', '', 'AUSBILDER · ÜBUNG'), el('h2', '', 'Übung leiten'));
  const schritte = el('ol', 'au-schritte');
  const schrittEls = SCHRITTE.map((s) => schritte.appendChild(el('li', '', s)));
  const naechster = el('p', 'au-naechster');
  const naechsterText = el('span');
  naechster.append(el('b', '', 'NÄCHSTER SCHRITT'), naechsterText);
  const tabelle = el('table', 'au-tabelle');
  karte.append(schritte, naechster, tabelle);

  const dialog = el('div', 'au-dialog');
  dialog.hidden = true;
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  const dSprecher = el('label');
  const dTitel = el('h2');
  const dText = el('p');
  const dErgebnis = el('div', 'au-ergebnis');
  const dAktionen = el('div', 'au-aktionen');
  dialog.append(dSprecher, dTitel, dText, dErgebnis, dAktionen);
  document.body.append(karte, dialog);

  let dialogOffen = false;
  let ausgeblendetFuer = null;

  function setDialogOffen(offen) {
    dialog.hidden = !offen;
    if (offen === dialogOffen) return;
    dialogOffen = offen;
    if (offen) {
      openUiOverlay(OVERLAY_ID);
      dialog.querySelector('button')?.focus();
    } else closeUiOverlay(OVERLAY_ID);
  }

  function knopf(text, handler, primaer = true) {
    const button = el('button', primaer ? 'au-primaer' : '', text);
    button.type = 'button';
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      handler();
    });
    return button;
  }

  function zeileRekrut(rekrut, auswertung) {
    const tr = el('tr');
    const name = el('td');
    name.append(el('span', '', rekrut.name));
    const quote = rekrut.durchgaenge.map((d) => prozent(d.quote)).join(' → ');
    if (quote) name.append(el('span', 'au-quote', quote));
    const stand = auswertung
      ? (rekrut.bestanden ? 'bestanden' : 'nicht bestanden')
      : 'offen';
    tr.append(
      name,
      el('td', '', `${rekrut.treffer}/${rekrut.schuss}`),
      el('td', '', `${rekrut.punkte}`),
      el('td', rekrut.bestanden ? 'au-ja' : auswertung ? 'au-nein' : '', stand),
    );
    return tr;
  }

  function kopf() {
    const tr = el('tr');
    for (const titel of ['Rekrut', 'Treffer', 'Punkte', 'Stand']) tr.append(el('th', '', titel));
    return tr;
  }

  function zeigeDialog(z) {
    dErgebnis.replaceChildren();
    dAktionen.replaceChildren();
    if (z.zustand === ZUSTAND.BRIEFING) {
      setDialogOffen(true);
      dialog.dataset.art = 'einweisung';
      dSprecher.textContent = 'DU · AUSBILDER';
      dTitel.textContent = BRIEFING.titel;
      dText.textContent = BRIEFING.text;
      dAktionen.append(knopf('Verstanden  (E)', onVerstanden));
      return;
    }
    if (z.zustand === ZUSTAND.AUSWERTUNG && z.ergebnis && ausgeblendetFuer !== z.ergebnis) {
      const e = z.ergebnis;
      setDialogOffen(true);
      dialog.dataset.art = e.bestanden ? 'bestanden' : 'nicht-bestanden';
      dSprecher.textContent = 'AUSBILDUNGSÜBERSICHT';
      dTitel.textContent = e.bestanden ? 'Bestanden' : 'Nicht bestanden';
      dText.textContent =
        `${e.punkte} von ${e.maxPunkte} Punkten, ${e.treffer} Treffer aus ${e.schuss} Schuss. ` +
        `Ein Rekrut besteht ab ${Math.round(BESTEHEN.minQuote * 100)} Prozent im letzten Durchgang und ${BESTEHEN.minPunkte} Punkten. ` +
        `${DURCHGAENGE} Durchgänge, die Quote steigt sichtbar an.`;
      const table = el('table', 'au-tabelle');
      table.append(kopf());
      for (const rekrut of e.rekruten) table.append(zeileRekrut(rekrut, true));
      dErgebnis.append(table);
      dAktionen.append(
        knopf('Übung wiederholen  (E)', onWiederholen),
        knopf('Schliessen', () => {
          ausgeblendetFuer = z.ergebnis;
          setDialogOffen(false);
        }, false),
      );
      return;
    }
    setDialogOffen(false);
    delete dialog.dataset.art;
  }

  /**
   * @param {object} z
   * @param {{ hinweis: string }} kontext
   */
  function render(z, { hinweis }) {
    if (!z.aktiv) {
      karte.hidden = true;
      ausgeblendetFuer = null;
      setDialogOffen(false);
      return;
    }
    karte.hidden = false;
    const aktiv = schrittIndex(z);
    schrittEls.forEach((li, i) => {
      li.classList.toggle('aktiv', i === aktiv);
      li.classList.toggle('erledigt', i < aktiv || (i === 4 && z.zustand === ZUSTAND.AUSWERTUNG));
    });
    naechsterText.textContent = hinweis;
    karte.classList.toggle('au-feuer', z.feuerFrei);
    const rekruten = z.zustand === ZUSTAND.AUSWERTUNG && z.ergebnis ? z.ergebnis.rekruten : z.rekruten;
    tabelle.replaceChildren(kopf());
    for (const rekrut of rekruten) tabelle.append(zeileRekrut(rekrut, z.zustand === ZUSTAND.AUSWERTUNG));
    if (z.zustand !== ZUSTAND.AUSWERTUNG) ausgeblendetFuer = null;
    zeigeDialog(z);
  }

  return { render, element: karte };
}

export function befehlHinweis(z, { amPlatz, rolle }) {
  if (rolle !== 'Ausbilder') return 'Wechsle zur Rolle Ausbilder (Taste 2), um die Übung zu leiten.';
  if (z.zustand === ZUSTAND.BRIEFING) return 'Lies die Einweisung und bestätige mit E oder «Verstanden».';
  if (z.stellung === 'unterwegs') return 'Die Rekruten beziehen Stellung …';
  if (!amPlatz && z.zustand !== ZUSTAND.AUSWERTUNG) return 'Geh zum Schiessstand (gelbe Markierung). Befehle gelten nur auf der Anlage.';
  if (z.zustand === ZUSTAND.SCHIESSEN) return `${TASTEN.feuer_ein.taste} · Feuer einstellen, oder die Serie zu Ende beobachten.`;
  if (z.zustand === ZUSTAND.BEFEHL && z.erwartet && TASTEN[z.erwartet]) {
    const taste = TASTEN[z.erwartet];
    return `${taste.taste} · ${taste.text}`;
  }
  if (z.zustand === ZUSTAND.AUSWERTUNG) {
    return z.ergebnis?.bestanden
      ? 'Übung bestanden. Ausbildungsübersicht prüfen oder mit E wiederholen.'
      : 'Nicht bestanden. Ausbildungsübersicht prüfen oder mit E wiederholen.';
  }
  return '';
}
