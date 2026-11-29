// Alpenwacht – Missionsanzeige Schiessstand: Auftragskarte (Schritte, Zähler, nächster Schritt)
// und Dialog für Einweisung und Auswertung. Reines DOM, gestaltet passend zum Prototyp-HUD.
import './schiessstand.css';
import { ZONEN, ZUSTAND, PHASEN, BESTEHEN, EINWEISUNG } from './schiessstand-logik.js';
import { closeUiOverlay, openUiOverlay } from '../ui/overlay.js';

const SCHRITTE = ['Einweisung', 'Phase 1', 'Phase 2', 'Auswertung'];
const OVERLAY_ID = 'schiessstand-dialog';
const ERGEBNIS_TEXT = {
  treffer: (s) => ZONEN[s.zone]?.label ?? 'Treffer',
  fremdscheibe: () => 'Fremde Scheibe',
  fehlschuss: () => 'Fehlschuss',
  nicht_geschossen: () => 'Nicht geschossen',
};

function el(tag, klasse, text) {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (text !== undefined) e.textContent = text;
  return e;
}

function schrittIndex(z) {
  if (z.zustand === ZUSTAND.BEREIT || z.zustand === ZUSTAND.EINWEISUNG) return 0;
  if (z.zustand === ZUSTAND.AUSWERTUNG) return 3;
  return 1 + z.phaseIndex;
}

/**
 * @param {{ onWeiter: () => void, onWiederholen: () => void }} aktionen
 */
export function createSchiessstandPanel({ onWeiter, onWiederholen }) {
  const karte = el('section', 'ms-karte');
  karte.id = 'mission-schiessstand';
  karte.setAttribute('aria-live', 'polite');
  karte.append(el('label', '', 'AUFTRAG · SCHIESSSTAND'), el('h2', '', 'Grundausbildung am Schiessstand'));
  const schritte = el('ol', 'ms-schritte');
  const schrittEls = SCHRITTE.map((s) => schritte.appendChild(el('li', '', s)));
  const naechster = el('p', 'ms-naechster');
  const naechsterText = el('span');
  naechster.append(el('b', '', 'NÄCHSTER SCHRITT'), naechsterText);
  const werte = el('div', 'ms-werte');
  const wert = (label) => {
    const d = el('div');
    const b = el('b');
    d.append(el('label', '', label), b);
    werte.append(d);
    return { d, b };
  };
  const wSchuss = wert('SCHUSS');
  const wPunkte = wert('PUNKTE');
  const wTreffer = wert('TREFFER');
  const wZeit = wert('ZEIT');
  const listeTitel = el('h3', 'ms-listentitel', 'SCHIESSBÜCHLEIN (AUSBILDER-SICHT)');
  const liste = el('ol', 'ms-liste');
  karte.append(schritte, naechster, werte, listeTitel, liste);

  const dialog = el('div', 'ms-dialog');
  dialog.hidden = true;
  dialog.setAttribute('role', 'dialog');
  const dSprecher = el('label');
  const dTitel = el('h2');
  const dText = el('p');
  const dErgebnis = el('div', 'ms-ergebnis');
  const dAktionen = el('div', 'ms-aktionen');
  dialog.append(dSprecher, dTitel, dText, dErgebnis, dAktionen);

  document.body.append(karte, dialog);

  let ausgeblendetFuer = null;
  let dialogOffen = false;

  function setDialogOffen(offen) {
    dialog.hidden = !offen;
    if (offen === dialogOffen) return;
    dialogOffen = offen;
    if (offen) openUiOverlay(OVERLAY_ID);
    else closeUiOverlay(OVERLAY_ID);
  }

  function knopf(text, handler, primaer = true) {
    const b = el('button', primaer ? 'ms-primaer' : '', text);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      handler();
    });
    return b;
  }

  function zeigeDialog(z, rolle) {
    dErgebnis.replaceChildren();
    dAktionen.replaceChildren();
    if (z.zustand === ZUSTAND.EINWEISUNG) {
      setDialogOffen(true);
      dialog.dataset.art = 'einweisung';
      dSprecher.textContent =
        rolle === 'Ausbilder'
          ? `DU ERTEILST DIE EINWEISUNG · ${z.einweisungSeite + 1}/${EINWEISUNG.length}`
          : `WACHTMEISTER BRUNNER · EINWEISUNG ${z.einweisungSeite + 1}/${EINWEISUNG.length}`;
      dTitel.textContent = z.einweisung.titel;
      dText.textContent = z.einweisung.text;
      const letzte = z.einweisungSeite === EINWEISUNG.length - 1;
      dAktionen.append(knopf(letzte ? 'Verstanden  (E)' : 'Weiter  (E)', onWeiter));
      return;
    }
    if (z.zustand === ZUSTAND.AUSWERTUNG && ausgeblendetFuer !== z.ergebnis) {
      const e = z.ergebnis;
      setDialogOffen(true);
      dialog.dataset.art = e.bestanden ? 'bestanden' : 'nicht-bestanden';
      dSprecher.textContent = rolle === 'Ausbilder' ? 'DEINE AUSWERTUNG ALS AUSBILDER' : 'AUSWERTUNG · WACHTMEISTER BRUNNER';
      dTitel.textContent = e.bestanden ? 'Bestanden' : 'Nicht bestanden';
      dText.textContent =
        `${e.punkte} von ${e.maxPunkte} Punkten, ${e.treffer} von ${e.schuss} Schuss auf der eigenen Scheibe. ` +
        `Gefordert: mindestens ${BESTEHEN.minPunkte} Punkte und ${BESTEHEN.minTreffer} Treffer.`;
      const tabelle = el('table');
      const zeile = (a, b) => {
        const tr = el('tr');
        tr.append(el('td', '', a), el('td', '', b));
        tabelle.append(tr);
      };
      for (const [zone, info] of Object.entries(ZONEN)) zeile(`${info.label} (${info.punkte} P.)`, `${e.proZone[zone]}×`);
      zeile('Fremde Scheibe (0 P.)', `${e.fremd}×`);
      zeile('Fehlschuss / nicht geschossen', `${e.fehl + e.nichtGeschossen}×`);
      dErgebnis.append(tabelle);
      dAktionen.append(
        knopf('Übung wiederholen  (E)', onWiederholen),
        knopf(
          'Schliessen',
          () => {
            ausgeblendetFuer = z.ergebnis;
            setDialogOffen(false);
          },
          false,
        ),
      );
      return;
    }
    setDialogOffen(false);
    delete dialog.dataset.art;
  }

  /**
   * @param {object} z Snapshot der Missionslogik
   * @param {{ rolle: string, naechsterSchritt: string, zurueckgestellt?: boolean }} kontext
   */
  function render(z, { rolle, naechsterSchritt, zurueckgestellt = false }) {
    if (zurueckgestellt) {
      karte.hidden = true;
      setDialogOffen(false);
      return;
    }
    karte.hidden = false;
    const aktiv = schrittIndex(z);
    schrittEls.forEach((li, i) => {
      li.classList.toggle('aktiv', i === aktiv);
      li.classList.toggle('erledigt', i < aktiv || (i === 3 && z.zustand === ZUSTAND.AUSWERTUNG));
    });
    naechsterText.textContent = naechsterSchritt;
    const phase = z.phase ?? PHASEN[0];
    const imSchiessen = z.zustand === ZUSTAND.BEREITSCHAFT || z.zustand === ZUSTAND.SCHIESSEN;
    wSchuss.b.textContent = imSchiessen ? `${z.schuesseInPhase}/${phase.schuss}` : `${z.schuesse.length}/10`;
    wPunkte.b.textContent = `${z.zwischenstand.punkte}`;
    wTreffer.b.textContent = `${z.zwischenstand.treffer}`;
    wZeit.d.hidden = z.restzeit === null;
    wZeit.b.textContent = z.restzeit === null ? '' : `${Math.ceil(z.restzeit)} s`;
    wZeit.d.classList.toggle('ms-knapp', z.restzeit !== null && z.restzeit <= 5);
    karte.classList.toggle('ms-feuer', z.feuerFrei);

    const ausbilderSicht = rolle === 'Ausbilder' && z.schuesse.length > 0;
    listeTitel.hidden = !ausbilderSicht;
    liste.hidden = !ausbilderSicht;
    if (ausbilderSicht) {
      liste.replaceChildren(
        ...z.schuesse.map((s) => {
          const li = el('li', `ms-${s.ergebnis}`);
          li.append(
            el('span', '', `Schuss ${s.nr} · P${s.phase + 1}`),
            el('span', '', ERGEBNIS_TEXT[s.ergebnis](s)),
            el('b', '', `${s.punkte} P.`),
          );
          return li;
        }),
      );
    }
    if (z.zustand !== ZUSTAND.AUSWERTUNG) ausgeblendetFuer = null;
    zeigeDialog(z, rolle);
  }

  return { render, element: karte };
}
