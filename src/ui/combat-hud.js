export function createCombatHud({ onResume }) {
  const reticle = document.querySelector('#reticle');
  const notice = document.querySelector('#notice');

  const hint = document.createElement('div');
  hint.id = 'combat-hint';
  hint.textContent = 'Klick: Mausblick · RMT: Zielen · LMT: Feuern · V: Perspektive · Esc: Pause';
  document.body.append(hint);

  const marker = document.createElement('div');
  marker.id = 'hit-marker';
  marker.textContent = '×';
  document.body.append(marker);

  const pause = document.createElement('div');
  pause.id = 'pause-menu';
  pause.innerHTML = '<div><small>ALPENWACHT</small><h2>PAUSE</h2><p>Esc löst den Mausblick. Setze den Einsatz fort, wenn du bereit bist.</p><button>Weiter</button></div>';
  const resumeButton = pause.querySelector('button');
  resumeButton.addEventListener('click', () => {
    resumeButton.textContent = 'Mausblick wird aktiviert …';
    try {
      Promise.resolve(onResume()).catch(() => {
        resumeButton.textContent = 'Nochmals klicken, um fortzufahren';
      });
    } catch {
      resumeButton.textContent = 'Nochmals klicken, um fortzufahren';
    }
    setTimeout(() => {
      if (pause.classList.contains('visible') && !document.pointerLockElement) {
        resumeButton.textContent = 'Nochmals klicken, um fortzufahren';
      }
    }, 350);
  });
  document.body.append(pause);

  let markerTimer;
  return {
    setAiming(aiming) {
      reticle.classList.toggle('aiming', aiming);
    },
    setPaused(paused) {
      pause.classList.toggle('visible', paused);
      if (!paused) resumeButton.textContent = 'Weiter';
    },
    setInfantryEnabled(enabled) {
      hint.hidden = !enabled;
      reticle.hidden = !enabled;
    },
    setPerspective(firstPerson) {
      notice.textContent = firstPerson ? 'Ego-Perspektive' : 'Third-Person-Perspektive';
    },
    showShotFeedback({ hit, zone }) {
      clearTimeout(markerTimer);
      marker.textContent = hit ? '×' : '–';
      marker.classList.toggle('miss', !hit);
      marker.classList.add('visible');
      notice.textContent = hit ? `Treffer · ${zone}` : 'Fehlschuss';
      markerTimer = setTimeout(() => marker.classList.remove('visible'), 180);
    },
  };
}
