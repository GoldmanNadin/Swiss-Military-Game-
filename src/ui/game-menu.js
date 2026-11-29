import { emit, on } from '../core/events.js';
import { closeUiOverlay, openUiOverlay } from './overlay.js';
import { loadSettings, saveSettings } from './settings.js';
import './game-menu.css';

const CONTROL_GROUPS = {
  infanterie: {
    title: 'Infanterie',
    entries: [
      ['W A S D', 'Bewegen'],
      ['Maus', 'Blickrichtung'],
      ['LMT', 'Feuern'],
      ['RMT', 'Zielen'],
      ['E', 'Interagieren / Ausbilden'],
      ['Z', 'Stellung beziehen'],
      ['F', 'Einsteigen / Feuer frei'],
      ['X', 'Feuer einstellen'],
      ['V', 'Ego- / Third-Person'],
      ['1–4', 'Rolle wechseln'],
      ['Esc', 'Pause'],
    ],
  },
  fahrzeug: {
    title: 'Geländewagen',
    entries: [
      ['W / S', 'Vorwärts / Rückwärts'],
      ['A / D', 'Lenken'],
      ['F', 'Aussteigen im Stillstand'],
      ['1–4', 'Rollenwechsel zu Fuss'],
      ['Esc', 'Pause'],
    ],
  },
  helikopter: {
    title: 'Helikopter',
    entries: [
      ['W / S', 'Vorwärts / Rückwärts'],
      ['A / D', 'Drehen'],
      ['R / F', 'Steigen / Sinken'],
      ['F', 'Aussteigen nach der Landung'],
      ['1–4', 'Rollenwechsel zu Fuss'],
      ['Esc', 'Pause'],
    ],
  },
};

const ROLE_HINTS = [
  [['W A S D', 'Bewegen'], ['Maus', 'Blick'], ['LMT / RMT', 'Feuern / Zielen'], ['F', 'Einsteigen'], ['V', 'Perspektive'], ['Esc', 'Pause']],
  [['W A S D', 'Bewegen'], ['Z', 'Stellung'], ['F', 'Feuer frei'], ['X', 'Feuer ein'], ['F', 'Einsteigen'], ['Esc', 'Pause']],
  [['W / S', 'Fahren'], ['A / D', 'Lenken'], ['F', 'Aussteigen'], ['Esc', 'Pause']],
  [['W / S', 'Fliegen'], ['A / D', 'Drehen'], ['R / F', 'Höhe'], ['F', 'Aussteigen'], ['Esc', 'Pause']],
];

const ROLE_GROUPS = ['infanterie', 'infanterie', 'fahrzeug', 'helikopter'];

function controlsMarkup(group) {
  const controls = CONTROL_GROUPS[group];
  return `
    <h3>${controls.title}</h3>
    <dl class="menu-controls">
      ${controls.entries.map(([key, action]) => `<div><dt>${key}</dt><dd>${action}</dd></div>`).join('')}
    </dl>
  `;
}

export function createGameMenu({
  onResume,
  onPausedChange,
  onSettingsChange,
  shouldUsePointerLock,
}) {
  const root = document.createElement('div');
  root.id = 'game-menu';
  root.innerHTML = `
    <div class="menu-backdrop"></div>
    <main class="menu-shell" aria-live="polite">
      <section data-screen="main">
        <p class="menu-eyebrow">ALPENWACHT · EINSATZZENTRALE</p>
        <h1>Bereit für den Dienst.</h1>
        <p>Wähle einen Bereich oder beginne eine geführte Ausbildung.</p>
        <div class="menu-main-actions">
          <button data-action="play" class="menu-primary">Spielen</button>
          <button data-mission-id="schiessstand">Schiessstand <small>Grundausbildung mit Wertung</small></button>
          <button data-mission-id="tutorial">Tutorial <small>Steuerung lernen und zum Schiessstand finden</small></button>
          <button data-mission-id="ausbilder-uebung">Ausbilder-Übung <small>Übung leiten und auswerten</small></button>
          <button data-open="roles">Rollenübersicht</button>
          <button data-open="controls">Steuerung</button>
          <button data-open="settings">Einstellungen</button>
        </div>
      </section>

      <section data-screen="pause" hidden>
        <p class="menu-eyebrow">ALPENWACHT</p>
        <h2>Pause</h2>
        <p>Der Einsatz ist angehalten. Der Mausblick ist freigegeben.</p>
        <div class="menu-stack">
          <button data-action="resume" class="menu-primary">Weiter</button>
          <button data-open="controls">Steuerung</button>
          <button data-open="settings">Einstellungen</button>
          <button data-action="return">Zurück zum Hauptmenü</button>
        </div>
      </section>

      <section data-screen="roles" hidden>
        <p class="menu-eyebrow">ROLLENÜBERSICHT</p>
        <h2>Dein Auftrag, deine Rolle.</h2>
        <div class="role-grid">
          <article><b>Rekrut</b><p>Bewegen, zielen und die Grundausbildung absolvieren.</p></article>
          <article><b>Ausbilder</b><p>Eine Schiessübung leiten, Befehle geben und den Lernfortschritt auswerten.</p></article>
          <article><b>Geländewagen</b><p>Das Einsatzgebiet am Boden erkunden.</p></article>
          <article><b>Helikopter</b><p>Aufklärung aus der Luft durchführen.</p></article>
        </div>
        <button data-action="back">Zurück</button>
      </section>

      <section data-screen="controls" hidden>
        <p class="menu-eyebrow">STEUERUNGSÜBERSICHT</p>
        <h2>Bedienung</h2>
        <div class="control-tabs" role="tablist">
          <button data-control-group="infanterie">Infanterie</button>
          <button data-control-group="fahrzeug">Fahrzeug</button>
          <button data-control-group="helikopter">Helikopter</button>
        </div>
        <div id="control-list"></div>
        <button data-action="back">Zurück</button>
      </section>

      <section data-screen="settings" hidden>
        <p class="menu-eyebrow">EINSTELLUNGEN</p>
        <h2>Spiel anpassen</h2>
        <form id="settings-form">
          <label>Maus-Empfindlichkeit <output id="sensitivity-value"></output>
            <input name="mouseSensitivity" type="range" min="0.25" max="2" step="0.05">
          </label>
          <label class="menu-check"><input name="invertY" type="checkbox"> Y-Achse invertieren</label>
          <label>Lautstärke <output id="volume-value"></output>
            <input name="volume" type="range" min="0" max="100" step="1">
          </label>
          <label class="menu-check"><input name="muted" type="checkbox"> Stumm</label>
          <label>Grafikqualität
            <select name="graphicsQuality">
              <option value="niedrig">Niedrig</option>
              <option value="mittel">Mittel</option>
              <option value="hoch">Hoch</option>
            </select>
          </label>
        </form>
        <p id="settings-status" role="status">Änderungen werden automatisch gespeichert.</p>
        <button data-action="back">Zurück</button>
      </section>

      <section data-screen="result" hidden>
        <p class="menu-eyebrow">MISSIONSBERICHT</p>
        <h2 id="mission-result-title">Mission beendet</h2>
        <p id="mission-result-summary"></p>
        <div class="menu-stack">
          <button data-action="result-resume" class="menu-primary">Weiter spielen</button>
          <button data-action="result-main">Zum Hauptmenü</button>
        </div>
      </section>

      <p class="menu-error" role="status"></p>
    </main>
  `;
  document.body.append(root);

  const screens = [...root.querySelectorAll('[data-screen]')];
  const error = root.querySelector('.menu-error');
  const footer = document.querySelector('footer');
  const controlList = root.querySelector('#control-list');
  const form = root.querySelector('#settings-form');
  const settingsStatus = root.querySelector('#settings-status');
  const resultTitle = root.querySelector('#mission-result-title');
  const resultSummary = root.querySelector('#mission-result-summary');
  let screen = 'main';
  let parentScreen = 'main';
  let currentRole = 0;
  let settings = loadSettings();

  function setPaused(paused) {
    onPausedChange(paused);
    if (paused && document.pointerLockElement) document.exitPointerLock();
  }

  function show(nextScreen, parent = screen) {
    screen = nextScreen;
    if (['controls', 'settings', 'roles'].includes(nextScreen)) parentScreen = parent;
    root.hidden = false;
    openUiOverlay('game-menu');
    screens.forEach((element) => { element.hidden = element.dataset.screen !== nextScreen; });
    error.textContent = '';
    root.querySelector(`[data-screen="${nextScreen}"] button`)?.focus();
    setPaused(true);
  }

  async function enterGame(missionId) {
    const origin = screen;
    error.textContent = '';
    closeUiOverlay('game-menu');
    root.hidden = true;
    screen = null;
    setPaused(false);

    try {
      if (shouldUsePointerLock()) await onResume();
      if (missionId) emit('ui:mission-start', { missionId });
    } catch {
      show(origin === 'main' ? 'main' : 'pause');
      error.textContent = 'Der Mausblick konnte nicht aktiviert werden. Bitte erneut versuchen.';
    }
  }

  function renderControls(group = ROLE_GROUPS[currentRole]) {
    controlList.innerHTML = controlsMarkup(group);
    root.querySelectorAll('[data-control-group]').forEach((button) => {
      button.classList.toggle('active', button.dataset.controlGroup === group);
    });
  }

  function renderFooter() {
    footer.innerHTML = `${ROLE_HINTS[currentRole]
      .map(([key, action]) => `<b>${key}</b> ${action}`)
      .join(' ')}<span>3D PROTOTYP · FIKTIVES ÜBUNGSGEBIET</span>`;
  }

  function fillSettingsForm() {
    form.elements.mouseSensitivity.value = settings.mouseSensitivity;
    form.elements.invertY.checked = settings.invertY;
    form.elements.volume.value = settings.volume;
    form.elements.muted.checked = settings.muted;
    form.elements.graphicsQuality.value = settings.graphicsQuality;
    root.querySelector('#sensitivity-value').textContent = `${settings.mouseSensitivity.toFixed(2)}×`;
    root.querySelector('#volume-value').textContent = `${settings.volume} %`;
  }

  function showMissionResult(result, aborted = false) {
    const missionName = result?.missionId === 'tutorial'
      ? 'Tutorial'
      : result?.missionId === 'ausbilder-uebung'
        ? 'Ausbilder-Übung'
        : 'Schiessstand';
    if (aborted) {
      resultTitle.textContent = `${missionName} abgebrochen`;
      resultSummary.textContent = 'Die Mission wurde beendet. Du kannst weiterspielen oder zum Hauptmenü zurückkehren.';
    } else {
      const bestanden = result?.bestanden !== false;
      resultTitle.textContent = bestanden ? `${missionName} abgeschlossen` : `${missionName} nicht bestanden`;
      const hasScore = Number.isFinite(result?.punkte) && Number.isFinite(result?.maxPunkte);
      resultSummary.textContent = hasScore
        ? `Ergebnis: ${result.punkte} von ${result.maxPunkte} Punkten.`
        : 'Die Mission ist abgeschlossen.';
    }
    show('result');
  }

  on('mission:completed', (result) => showMissionResult(result));
  on('mission:aborted', (result) => {
    if (['neu_gestartet', 'andere_mission', 'menue'].includes(result?.grund)) return;
    showMissionResult(result, true);
  });

  root.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    emit('ui:click');
    if (button.dataset.action === 'play') enterGame();
    if (button.dataset.missionId) enterGame(button.dataset.missionId);
    if (button.dataset.action === 'resume') enterGame();
    if (button.dataset.action === 'result-resume') enterGame();
    if (button.dataset.action === 'result-main') {
      emit('ui:return-to-menu');
      show('main');
    }
    if (button.dataset.action === 'return') {
      emit('ui:return-to-menu');
      show('main');
    }
    if (button.dataset.action === 'back') show(parentScreen);
    if (button.dataset.open) {
      const origin = screen;
      show(button.dataset.open, origin);
      if (button.dataset.open === 'controls') renderControls();
      if (button.dataset.open === 'settings') fillSettingsForm();
    }
    if (button.dataset.controlGroup) renderControls(button.dataset.controlGroup);
  });

  form.addEventListener('input', () => {
    settings = saveSettings({
      mouseSensitivity: form.elements.mouseSensitivity.value,
      invertY: form.elements.invertY.checked,
      volume: form.elements.volume.value,
      muted: form.elements.muted.checked,
      graphicsQuality: form.elements.graphicsQuality.value,
    });
    fillSettingsForm();
    onSettingsChange(settings);
    emit('settings:changed', settings);
    settingsStatus.textContent = 'Gespeichert.';
  });

  addEventListener('keydown', (event) => {
    if (event.code !== 'Escape' || event.repeat) return;
    if (screen === null) {
      show('pause');
    } else if (['controls', 'settings', 'roles'].includes(screen)) {
      show(parentScreen);
    } else if (screen === 'pause' || screen === 'result') {
      enterGame();
    }
  });

  fillSettingsForm();
  renderControls();
  renderFooter();
  onSettingsChange(settings);
  openUiOverlay('game-menu');
  setPaused(true);

  return {
    handlePointerPause(isPaused) {
      if (isPaused && screen === null) show('pause');
      if (!isPaused && screen === 'pause') {
        closeUiOverlay('game-menu');
        root.hidden = true;
        screen = null;
        setPaused(false);
      }
    },
    setRole(roleIndex) {
      currentRole = roleIndex;
      renderFooter();
    },
    openPause() {
      show('pause');
    },
    showMainMenu() {
      emit('ui:return-to-menu');
      show('main');
    },
    getSettings() {
      return { ...settings };
    },
  };
}
