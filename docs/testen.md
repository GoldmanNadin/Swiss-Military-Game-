# Testen

Kurzanleitung für den lokalen Start, den Produktionsbuild, den Smoke-Test und die Prüfung in GitHub Actions.

Voraussetzung: Node.js 22.12 oder neuer, wie in `START-HIER.txt`. Abhängigkeiten kommen aus `package-lock.json`.

## Spiel lokal starten

```bash
npm ci
npm run dev
```

Die Adresse aus dem Terminal im Browser öffnen. `index.html` nicht per Doppelklick öffnen; das Spiel braucht den Vite-Entwicklungsserver.

## Produktionsbuild

```bash
npm run build
npm run preview
```

`npm run build` schreibt den Build nach `dist/`. `npm run preview` liefert genau diesen Build aus.

## Smoke-Test

Der Smoke-Test (`tests/smoke.spec.js`) öffnet den Produktionsbuild in headless Chromium und prüft drei Dinge:

- Die Seite lädt.
- Jeder Konsolenfehler und jeder unbehandelte Seitenfehler lässt den Test fehlschlagen.
- In `#scene` liegt ein Canvas mit Grösse ungleich null. Ein WebGL- oder WebGL2-Kontext lässt sich holen, und über mehrere Frames wird tatsächlich etwas gezeichnet.

In CI gibt es keine GPU. Playwright startet Chromium deshalb mit SwiftShader (`--use-angle=swiftshader`, `--enable-unsafe-swiftshader`).

```bash
npm run build
npx playwright install --with-deps chromium
npm run test:smoke
```

`npm run test:smoke` startet `vite preview` selbst und erwartet einen vorhandenen Build. Der HTML-Bericht liegt anschliessend in `playwright-report/`.

Konsolenfehler werden nicht ausgefiltert. Im geprüften Prototyp trat keiner auf. Das einmalige Auslesen eines Bildpunkts kann in Chromium die Warnung «GPU stall due to ReadPixels» erzeugen. Das ist eine Performance-Warnung des Browsers wegen dieser Prüfung, kein Spielfehler. Warnungen beenden den Test nicht. Eine Allowlist gibt es nur, wenn eine klar harmlose Drittanbieter- oder Browser-Meldung tatsächlich auftritt und in `tests/smoke.spec.js` begründet wird. Spielcode wird in diesem Branch nicht geändert, um einen echten Fehler zu verstecken.

## Was CI prüft

Bei Push und Pull Request nach `main` führt `.github/workflows/ci.yml` aus:

1. `npm ci` unter Node.js 22, mit npm-Cache
2. `npm run build`
3. Installation von Chromium inklusive Systembibliotheken
4. `npm run test:smoke`

Schlägt ein Schritt fehl, lädt der Workflow den Playwright-Bericht (`playwright-report/` und `test-results/`) als Artifact hoch.
