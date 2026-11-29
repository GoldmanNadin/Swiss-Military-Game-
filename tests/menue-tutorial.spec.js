import { expect, test } from '@playwright/test';

test.describe.configure({ timeout: 120_000 });

const SETTINGS_KEY = 'alpenwacht:einstellungen';

function watchErrors(page) {
  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const location = message.location();
    const where = location.url ? ` (${location.url}:${location.lineNumber})` : '';
    consoleErrors.push(`${message.text()}${where}`);
  });
  page.on('pageerror', (error) => {
    pageErrors.push(error.stack || error.message);
  });
  return { consoleErrors, pageErrors };
}

async function installPointerLockShim(page) {
  await page.addInitScript(() => {
    let locked = null;
    Element.prototype.requestPointerLock = function requestPointerLock() {
      locked = this;
      document.dispatchEvent(new Event('pointerlockchange'));
      return Promise.resolve();
    };
    Document.prototype.exitPointerLock = function exitPointerLock() {
      if (!locked) return;
      locked = null;
      document.dispatchEvent(new Event('pointerlockchange'));
    };
    Object.defineProperty(Document.prototype, 'pointerLockElement', {
      configurable: true,
      get() {
        return locked;
      },
    });
  });
}

async function openE2E(page) {
  const response = await page.goto('./?e2e=1');
  expect(response?.ok(), `Unerwarteter HTTP-Status ${response?.status()}`).toBeTruthy();
  await expect(page.locator('#scene canvas')).toBeVisible();
  await expect(page.locator('#game-menu button[data-mission-id="tutorial"]')).toBeVisible();
  await expect.poll(() => page.evaluate(() => typeof window.__alpenwacht?.emit)).toBe('function');
}

async function trackMissions(page) {
  await page.evaluate(() => {
    window.__e2e = { completed: [], aborted: [], zustand: [] };
    window.__alpenwacht.on('mission:completed', (payload) => window.__e2e.completed.push(payload));
    window.__alpenwacht.on('mission:aborted', (payload) => window.__e2e.aborted.push(payload));
    window.__alpenwacht.on('mission:zustand', (payload) => window.__e2e.zustand.push(payload));
  });
}

async function releaseMoveKeys(page) {
  await page.keyboard.up('w');
  await page.keyboard.up('a');
  await page.keyboard.up('s');
  await page.keyboard.up('d');
}

async function positionOf(page) {
  return page.evaluate(() => window.__alpenwacht.position());
}

async function probeMoveKey(page, dx, dz) {
  let bestKey = null;
  let bestGain = 0.05;
  for (const key of ['w', 'a', 's', 'd']) {
    const before = await positionOf(page);
    await page.keyboard.down(key);
    await page.waitForTimeout(350);
    await page.keyboard.up(key);
    const after = await positionOf(page);
    const gain = (after.x - before.x) * dx + (after.z - before.z) * dz;
    if (gain > bestGain) {
      bestGain = gain;
      bestKey = key;
    }
  }
  return bestKey;
}

/**
 * Tastenwirkung nach dem Umschauen: W zeigt nicht mehr zuverlässig nach −Z.
 * Ein einzelner Puls kann in CI zwischen zwei langsame Bilder fallen und
 * nichts bewegen. Deshalb wird eine leere Runde nicht als Abbruch gewertet.
 */
async function walkTo(page, x, z, radius) {
  const deadline = Date.now() + 35_000;
  let key = null;
  try {
    while (Date.now() < deadline) {
      const position = await positionOf(page);
      const dx = x - position.x;
      const dz = z - position.z;
      const arrived = Math.hypot(dx, dz) <= radius;
      const completed = await page.evaluate(() => (window.__e2e?.completed?.length ?? 0) > 0);
      if (arrived || completed) return;
      if (!key) {
        key = await probeMoveKey(page, dx, dz);
        if (!key) await page.waitForTimeout(200);
        continue;
      }
      const before = await positionOf(page);
      await page.keyboard.down(key);
      await page.waitForTimeout(500);
      await page.keyboard.up(key);
      const after = await positionOf(page);
      const gain = (after.x - before.x) * dx + (after.z - before.z) * dz;
      if (gain <= 0.05) key = null;
    }
  } finally {
    await releaseMoveKeys(page);
  }
  const position = await positionOf(page);
  throw new Error(`Ziel ${x},${z} nicht erreicht. Position ${position.x.toFixed(1)},${position.z.toFixed(1)}`);
}

async function pointerLockOnCanvas(page) {
  return page.evaluate(() => document.pointerLockElement === document.querySelector('#scene canvas'));
}

async function tutorialTitle(page) {
  return page.locator('#mission-tutorial h2').innerText();
}

function assertNoErrors(errors) {
  expect(errors.pageErrors, errors.pageErrors.join('\n')).toEqual([]);
  expect(errors.consoleErrors, errors.consoleErrors.join('\n')).toEqual([]);
}

test('Nach «Tutorial beginnen» läuft die Figur sofort mit W', async ({ page }) => {
  const errors = watchErrors(page);
  await installPointerLockShim(page);
  await openE2E(page);
  await page.locator('#game-menu button[data-mission-id="tutorial"]').click();
  await page.locator('#mission-tutorial button', { hasText: 'Tutorial beginnen' }).click();
  await expect.poll(() => tutorialTitle(page)).toContain('Bewegen');
  const before = await positionOf(page);
  await page.keyboard.down('w');
  await page.waitForTimeout(800);
  await page.keyboard.up('w');
  const after = await positionOf(page);
  expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeGreaterThan(1);
  assertNoErrors(errors);
});

test('Escape pausiert, Fortsetzen gibt die Bewegung zurück', async ({ page }) => {
  const errors = watchErrors(page);
  await installPointerLockShim(page);
  await openE2E(page);
  await page.locator('#game-menu button[data-action="play"]').click();
  await expect(page.locator('#game-menu')).toBeHidden();

  const before = await positionOf(page);
  await page.keyboard.down('w');
  await page.waitForTimeout(800);
  await page.keyboard.up('w');
  const moved = await positionOf(page);
  expect(Math.hypot(moved.x - before.x, moved.z - before.z)).toBeGreaterThan(1);

  await page.keyboard.press('Escape');
  await expect(page.locator('#game-menu [data-screen="pause"]')).toBeVisible();
  expect(await pointerLockOnCanvas(page)).toBe(false);
  const pausedAt = await positionOf(page);
  await page.keyboard.down('w');
  await page.waitForTimeout(800);
  await page.keyboard.up('w');
  const stayed = await positionOf(page);
  expect(Math.hypot(stayed.x - pausedAt.x, stayed.z - pausedAt.z)).toBeLessThan(0.05);

  await page.locator('#game-menu button[data-action="resume"]').click();
  await expect(page.locator('#game-menu')).toBeHidden();
  const resumeAt = await positionOf(page);
  await page.keyboard.down('w');
  await page.waitForTimeout(800);
  await page.keyboard.up('w');
  const after = await positionOf(page);
  expect(Math.hypot(after.x - resumeAt.x, after.z - resumeAt.z)).toBeGreaterThan(1);
  assertNoErrors(errors);
});

test('Tutorial: sieben Schritte, ein Abschluss, dann E zum Schiessstand', async ({ page }) => {
  const errors = watchErrors(page);
  await installPointerLockShim(page);
  await openE2E(page);
  await trackMissions(page);

  const tutorialButton = page.locator('#game-menu button[data-mission-id="tutorial"]');
  await tutorialButton.click();
  await expect(page.locator('#mission-tutorial h2')).toHaveText('Grundausbildung: Erste Schritte');
  expect(await pointerLockOnCanvas(page)).toBe(false);
  await page.locator('#mission-tutorial button', { hasText: 'Tutorial beginnen' }).click();
  await expect.poll(() => tutorialTitle(page)).toContain('Bewegen');
  await walkTo(page, 0, 26, 2);
  await expect.poll(() => tutorialTitle(page)).toContain('Umschauen');

  expect(await pointerLockOnCanvas(page)).toBe(true);
  await page.evaluate(() => {
    window.dispatchEvent(new MouseEvent('mousemove', { movementX: -900, bubbles: true }));
  });
  await expect.poll(() => tutorialTitle(page)).toContain('Zielen');

  await page.evaluate(() => {
    window.dispatchEvent(new PointerEvent('pointerdown', { button: 2, bubbles: true }));
  });
  await expect.poll(() => tutorialTitle(page)).toContain('Schiessen');

  await page.evaluate(() => {
    window.__alpenwacht.emit('shot:fired', {
      shotId: 'e2e-tutorial-schuss',
      shooterRole: 'Rekrut',
      timestamp: Date.now(),
    });
  });
  await expect.poll(() => tutorialTitle(page)).toContain('Perspektive');
  await page.keyboard.press('v');
  await expect.poll(() => tutorialTitle(page)).toContain('Pause');

  await page.keyboard.press('Escape');
  await expect(page.locator('#game-menu [data-screen="pause"]')).toBeVisible();
  expect(await pointerLockOnCanvas(page)).toBe(false);
  await page.locator('#game-menu button[data-action="resume"]').click();
  await expect(page.locator('#game-menu')).toBeHidden();
  await expect.poll(() => tutorialTitle(page)).toContain('Schiessstand');

  await walkTo(page, 17.2, -9.6, 3.5);
  await expect.poll(() => page.evaluate(() => window.__e2e.completed.length)).toBe(1);
  const completed = await page.evaluate(() => window.__e2e.completed[0]);
  expect(completed.missionId).toBe('tutorial');
  expect(completed.bestanden).toBe(true);
  expect(completed.punkte).toBe(7);
  expect(completed.maxPunkte).toBe(7);

  const weiter = page.locator('#game-menu button[data-action="result-resume"]');
  await expect(weiter).toBeVisible();
  expect(await pointerLockOnCanvas(page)).toBe(false);
  await weiter.click();
  await expect(page.locator('#game-menu')).toBeHidden();
  await page.keyboard.press('e');
  await expect(page.locator('.ms-dialog')).toBeVisible();
  await expect(page.locator('.ms-dialog h2')).toHaveText('Auftrag');
  const schiessstand = await page.evaluate(() => window.__e2e.zustand.filter((entry) => (
    entry.missionId === 'schiessstand' && entry.zustand === 'einweisung'
  )));
  expect(schiessstand.length).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.__e2e.completed.length)).toBe(1);

  assertNoErrors(errors);
});

test('Pointer-Lock: offene Menüs geben die Maus frei und Buttons sind klickbar', async ({ page }) => {
  const errors = watchErrors(page);
  await installPointerLockShim(page);
  await openE2E(page);

  expect(await pointerLockOnCanvas(page)).toBe(false);
  await page.locator('#game-menu [data-screen="main"] button[data-open="settings"]').click();
  await expect(page.locator('#settings-form input[name="volume"]')).toBeVisible();
  expect(await pointerLockOnCanvas(page)).toBe(false);
  await page.locator('#game-menu [data-screen="settings"] button[data-action="back"]').click();

  await page.locator('#game-menu button[data-action="play"]').click();
  await expect(page.locator('#game-menu')).toBeHidden();
  expect(await pointerLockOnCanvas(page)).toBe(true);

  await page.keyboard.press('Escape');
  await expect(page.locator('#game-menu [data-screen="pause"]')).toBeVisible();
  expect(await pointerLockOnCanvas(page)).toBe(false);
  await page.locator('#game-menu [data-screen="pause"] button[data-open="settings"]').click();
  await expect(page.locator('#settings-form')).toBeVisible();
  expect(await pointerLockOnCanvas(page)).toBe(false);
  await page.locator('#settings-form input[name="volume"]').click();
  await page.locator('#game-menu [data-screen="settings"] button[data-action="back"]').click();
  await page.locator('#game-menu button[data-action="resume"]').click();

  await page.evaluate(() => {
    window.__alpenwacht.emit('ui:mission-start', { missionId: 'tutorial' });
  });
  const briefing = page.locator('#mission-tutorial button', { hasText: 'Tutorial beginnen' });
  await expect(briefing).toBeVisible();
  expect(await pointerLockOnCanvas(page)).toBe(false);
  await briefing.click();

  await page.evaluate(() => {
    window.__alpenwacht.emit('mission:completed', {
      missionId: 'schiessstand',
      bestanden: true,
      punkte: 80,
      maxPunkte: 100,
      treffer: 8,
    });
  });
  const result = page.locator('#game-menu button[data-action="result-resume"]');
  await expect(result).toBeVisible();
  expect(await pointerLockOnCanvas(page)).toBe(false);
  await result.click();
  await expect(page.locator('#game-menu')).toBeHidden();

  assertNoErrors(errors);
});

test('Einstellungen: Lautstärke bleibt nach dem Neuladen', async ({ page }) => {
  const errors = watchErrors(page);
  await openE2E(page);
  await page.locator('#game-menu [data-screen="main"] button[data-open="settings"]').click();
  const volume = page.locator('#settings-form input[name="volume"]');
  await volume.fill('37');
  await expect(page.locator('#volume-value')).toHaveText('37 %');
  await expect.poll(() => page.evaluate((key) => {
    const stored = JSON.parse(localStorage.getItem(key) || 'null');
    return stored?.volume;
  }, SETTINGS_KEY)).toBe(37);

  await page.reload();
  await expect(page.locator('#game-menu [data-screen="main"] button[data-open="settings"]')).toBeVisible();
  await page.locator('#game-menu [data-screen="main"] button[data-open="settings"]').click();
  await expect(volume).toHaveValue('37');
  await expect(page.locator('#volume-value')).toHaveText('37 %');
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).volume, SETTINGS_KEY)).toBe(37);

  assertNoErrors(errors);
});
