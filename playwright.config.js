import { defineConfig, devices } from '@playwright/test';
import { pagesBase } from './vite.config.js';

const port = 4173;
// Der Produktionsbuild hängt unter pagesBase. `page.goto('/')` würde den Pfad
// verwerfen, deshalb navigiert der Test relativ zu dieser baseURL.
const baseURL = `http://127.0.0.1:${port}${pagesBase}`;

// Headless-Chromium in CI hat keine GPU. SwiftShader liefert ein Software-WebGL,
// das seit neueren Chromium-Versionen explizit freigeschaltet werden muss.
const swiftShaderArgs = [
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
  '--enable-webgl',
  '--disable-gpu-sandbox',
  '--disable-dev-shm-usage',
];

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
  ],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    viewport: { width: 1280, height: 720 },
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: { args: swiftShaderArgs },
      },
    },
  ],
  webServer: {
    command: `npm run preview -- --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
