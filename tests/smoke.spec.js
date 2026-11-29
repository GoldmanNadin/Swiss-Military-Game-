import { expect, test } from '@playwright/test';
import { pagesBase } from '../vite.config.js';

// Konsolenfehler und unbehandelte Ausnahmen lassen den Test fehlschlagen.
// Es gibt keine Allowlist: im aktuellen Prototyp trat kein Konsolenfehler auf.
// readPixels kann in Chromium eine Warnung «GPU stall due to ReadPixels» auslösen.
// Das ist eine Performance-Warnung des Browsers wegen dieser Prüfung, kein Spielfehler,
// und Warnungen beenden den Test nicht.

test('Produktionsbuild zeigt eine WebGL-Leinwand ohne Konsolenfehler', async ({ page }) => {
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

  const response = await page.goto('./');
  expect(response, 'Die Seite muss antworten.').not.toBeNull();
  expect(response.ok(), `Unerwarteter HTTP-Status ${response.status()}`).toBeTruthy();
  expect(new URL(page.url()).pathname.startsWith(pagesBase)).toBeTruthy();
  await expect(page).toHaveTitle(/Alpenwacht/);

  const canvas = page.locator('#scene canvas');
  await expect(canvas).toHaveCount(1);
  await expect(canvas).toBeVisible();

  const probe = await page.evaluate(async () => {
    const element = document.querySelector('#scene canvas');
    if (!(element instanceof HTMLCanvasElement)) {
      return { error: 'Kein Canvas in #scene.' };
    }

    const rect = element.getBoundingClientRect();
    const gl2 = element.getContext('webgl2');
    const gl = gl2 || element.getContext('webgl');
    if (!gl) {
      return {
        error: 'Weder WebGL2 noch WebGL lieferte einen Kontext.',
        width: rect.width,
        height: rect.height,
        drawingBufferWidth: element.width,
        drawingBufferHeight: element.height,
      };
    }

    let frames = 0;
    /** @type {number[] | null} */
    let sample = null;
    await new Promise((resolve) => {
      const started = performance.now();
      const tick = () => {
        frames += 1;
        const done = frames >= 6 || performance.now() - started > 2000;
        if (done && !gl.isContextLost()) {
          const pixels = new Uint8Array(4);
          const x = Math.max(0, Math.floor(gl.drawingBufferWidth / 2));
          const y = Math.max(0, Math.floor(gl.drawingBufferHeight / 2));
          gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          sample = Array.from(pixels);
        }
        if (done) resolve();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });

    const version = gl.getParameter(gl.VERSION);
    return {
      context: gl2 ? 'webgl2' : 'webgl',
      version: typeof version === 'string' ? version : String(version),
      contextLost: gl.isContextLost(),
      width: rect.width,
      height: rect.height,
      drawingBufferWidth: gl.drawingBufferWidth,
      drawingBufferHeight: gl.drawingBufferHeight,
      frames,
      sample,
    };
  });

  console.log(
    `WebGL ${probe.context || '-'} ${probe.version || ''} · Canvas ${probe.width}×${probe.height} · Frames ${probe.frames} · Pixel ${JSON.stringify(probe.sample)}`,
  );

  expect(probe.error, probe.error || '').toBeUndefined();
  expect(probe.contextLost, 'Der WebGL-Kontext ging verloren.').toBe(false);
  expect(probe.width, 'Canvas-Breite').toBeGreaterThan(0);
  expect(probe.height, 'Canvas-Höhe').toBeGreaterThan(0);
  expect(probe.drawingBufferWidth).toBeGreaterThan(0);
  expect(probe.drawingBufferHeight).toBeGreaterThan(0);
  expect(probe.context === 'webgl2' || probe.context === 'webgl').toBeTruthy();
  expect(probe.version).toMatch(/WebGL/i);
  expect(probe.frames, 'Die Renderschleife soll mehrere Frames zeichnen.').toBeGreaterThanOrEqual(3);
  expect(
    probe.sample?.some((channel) => channel !== 0),
    `Mindestens ein Bildpunkt soll gezeichnet sein. Probe: ${JSON.stringify(probe.sample)}`,
  ).toBeTruthy();

  expect(pageErrors, `Unbehandelte Seitenfehler:\n${pageErrors.join('\n')}`).toEqual([]);
  expect(consoleErrors, `Konsolenfehler:\n${consoleErrors.join('\n')}`).toEqual([]);
});
