export function createCombatHud() {
  const reticle = document.querySelector('#reticle');
  const notice = document.querySelector('#notice');

  const marker = document.createElement('div');
  marker.id = 'hit-marker';
  marker.textContent = '×';
  document.body.append(marker);

  let markerTimer;
  return {
    setAiming(aiming) {
      reticle.classList.toggle('aiming', aiming);
    },
    setInfantryEnabled(enabled) {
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
