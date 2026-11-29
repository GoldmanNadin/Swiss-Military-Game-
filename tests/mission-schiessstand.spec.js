import { expect, test } from '@playwright/test';

test.describe.configure({ timeout: 90_000 });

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

async function openRange(page) {
  await page.addInitScript(() => {
    Element.prototype.requestPointerLock = () => Promise.resolve();
    Document.prototype.exitPointerLock = () => {};
  });
  const response = await page.goto('./?e2e=1');
  expect(response?.ok(), `Unerwarteter HTTP-Status ${response?.status()}`).toBeTruthy();
  await expect(page.locator('#scene canvas')).toBeVisible();
  await page.locator('#game-menu button[data-action="play"]').click();
  await expect(page.locator('#game-menu')).toBeHidden();
  await expect(page.locator('#mission-schiessstand')).toBeVisible();
  await expect.poll(() => page.evaluate(() => typeof window.__alpenwacht?.emit)).toBe('function');
  await page.evaluate(() => {
    window.__e2e = { completed: [], aborted: [] };
    window.__alpenwacht.on('mission:completed', (payload) => window.__e2e.completed.push(payload));
    window.__alpenwacht.on('mission:aborted', (payload) => window.__e2e.aborted.push(payload));
    window.__alpenwacht.emit('ui:mission-start', { missionId: 'schiessstand' });
  });
}

async function nextStep(page) {
  return page.locator('#mission-schiessstand .ms-naechster span').innerText();
}

async function releaseMoveKeys(page) {
  await page.keyboard.up('w');
  await page.keyboard.up('a');
  await page.keyboard.up('s');
  await page.keyboard.up('d');
}

/** Bei Blick nach −Z: W/S ändern z, A/D ändern x. Hält an, sobald der Punkt erreicht ist. */
async function walkTo(page, x, z, radius) {
  const deadline = Date.now() + 30_000;
  try {
    while (Date.now() < deadline) {
      const position = await page.evaluate(() => window.__alpenwacht.position());
      const dx = x - position.x;
      const dz = z - position.z;
      if (Math.hypot(dx, dz) <= radius) return position;
      await releaseMoveKeys(page);
      if (dz < -0.35) await page.keyboard.down('w');
      else if (dz > 0.35) await page.keyboard.down('s');
      if (dx > 0.35) await page.keyboard.down('d');
      else if (dx < -0.35) await page.keyboard.down('a');
      await page.waitForTimeout(80);
    }
  } finally {
    await releaseMoveKeys(page);
  }
  const position = await page.evaluate(() => window.__alpenwacht.position());
  throw new Error(`Ziel ${x},${z} nicht erreicht. Position ${position.x.toFixed(1)},${position.z.toFixed(1)}`);
}

async function confirmShots(page, count, prefix) {
  await page.evaluate(({ count, prefix }) => {
    for (let index = 0; index < count; index += 1) {
      window.__alpenwacht.emit('hit:confirmed', {
        shotId: `${prefix}-${index}`,
        targetId: 'schiessstand-ziel-3',
        shooterRole: 'Rekrut',
        zone: 'Zentrum',
        hitPoint: { x: 44.5, y: 1.2, z: -12 },
        distance: 25,
        timestamp: Date.now() + index,
      });
    }
  }, { count, prefix });
}

test('Schiessstand: Einweisung, Phasen und Auswertung', async ({ page }) => {
  const errors = watchErrors(page);
  await openRange(page);

  await walkTo(page, 17.2, -9.6, 3.2);
  await page.keyboard.press('e');
  await expect(page.locator('.ms-dialog')).toBeVisible();

  for (let pageIndex = 0; pageIndex < 3; pageIndex += 1) {
    await page.locator('.ms-dialog button').click();
  }
  await expect.poll(() => nextStep(page)).toMatch(/Stand 3|bereit/);

  await walkTo(page, 19.5, -12, 1.1);
  await page.keyboard.press('e');
  await expect.poll(() => nextStep(page)).toMatch(/Feuer frei/);

  await confirmShots(page, 5, 'phase1');
  await expect.poll(() => nextStep(page)).toMatch(/bereit zu melden|Phase 2/);
  await page.keyboard.press('e');
  await expect.poll(() => nextStep(page)).toMatch(/Feuer frei/);

  await confirmShots(page, 5, 'phase2');

  await expect.poll(() => page.evaluate(() => window.__e2e.completed.length)).toBe(1);
  const completed = await page.evaluate(() => window.__e2e.completed[0]);
  expect(completed.missionId).toBe('schiessstand');
  expect(typeof completed.bestanden).toBe('boolean');
  expect(typeof completed.punkte).toBe('number');
  expect(typeof completed.treffer).toBe('number');
  expect(completed.punkte).toBeGreaterThanOrEqual(60);
  expect(completed.punkte).toBeLessThanOrEqual(100);
  expect(completed.treffer).toBeGreaterThanOrEqual(7);
  expect(completed.treffer).toBeLessThanOrEqual(10);
  expect(completed.bestanden).toBe(true);
  expect(completed.punkte).toBe(100);
  expect(completed.treffer).toBe(10);

  expect(errors.pageErrors, errors.pageErrors.join('\n')).toEqual([]);
  expect(errors.consoleErrors, errors.consoleErrors.join('\n')).toEqual([]);
});

test('Schiessstand: Abbruch sendet mission:aborted', async ({ page }) => {
  const errors = watchErrors(page);
  await openRange(page);

  await walkTo(page, 17.2, -9.6, 3.2);
  await page.keyboard.press('e');
  await expect(page.locator('.ms-dialog')).toBeVisible();

  await page.locator('#reset').click();
  await expect.poll(() => page.evaluate(() => window.__e2e.aborted.length)).toBe(1);
  const aborted = await page.evaluate(() => window.__e2e.aborted[0]);
  expect(aborted.missionId).toBe('schiessstand');
  expect(aborted.grund).toBe('neustart');
  expect(aborted.zustand).toBe('einweisung');

  expect(errors.pageErrors, errors.pageErrors.join('\n')).toEqual([]);
  expect(errors.consoleErrors, errors.consoleErrors.join('\n')).toEqual([]);
});
