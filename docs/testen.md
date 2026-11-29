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

`npm run build` schreibt den Build nach `dist/`. Dieser Build ist für GitHub Pages vorbereitet: Skripte und Styles liegen unter `/Swiss-Military-Game-/`. `npm run preview` liefert genau diesen Build unter demselben Pfad aus, zum Beispiel `http://127.0.0.1:4173/Swiss-Military-Game-/`. `npm run dev` bleibt bei `/` und ist davon nicht betroffen.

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

`npm run test:smoke` startet `vite preview` selbst und erwartet einen vorhandenen Build. Der Test öffnet den Pages-Pfad `/Swiss-Military-Game-/`, nicht die Wurzel `/`. Der HTML-Bericht liegt anschliessend in `playwright-report/`.

Konsolenfehler werden nicht ausgefiltert. Im geprüften Prototyp trat keiner auf. Das einmalige Auslesen eines Bildpunkts kann in Chromium die Warnung «GPU stall due to ReadPixels» erzeugen. Das ist eine Performance-Warnung des Browsers wegen dieser Prüfung, kein Spielfehler. Warnungen beenden den Test nicht. Eine Allowlist gibt es nur, wenn eine klar harmlose Drittanbieter- oder Browser-Meldung tatsächlich auftritt und in `tests/smoke.spec.js` begründet wird. Spielcode wird in diesem Branch nicht geändert, um einen echten Fehler zu verstecken.

## Was CI prüft

Bei Push und Pull Request nach `main` führt `.github/workflows/ci.yml` aus:

1. `npm ci` unter Node.js 22, mit npm-Cache
2. `npm test` (inkl. Treffer-Regression)
3. `npm run build`
4. Installation von Chromium inklusive Systembibliotheken
5. `npm run test:smoke`

Schlägt ein Schritt fehl, lädt der Workflow den Playwright-Bericht (`playwright-report/` und `test-results/`) als Artifact hoch.

## Online-Version

Ohne lokale Installation spielbar unter:

https://goldmannadin.github.io/Swiss-Military-Game-/

Ein Push auf `main` startet den Workflow «Deploy» (`.github/workflows/deploy.yml`). Er baut das Spiel, führt denselben Smoke-Test aus und lädt `dist/` erst danach als Pages-Artifact hoch. Der Job «GitHub Pages» hängt an diesem Job (`needs`). Schlägt der Build oder der Smoke-Test fehl, wird nichts veröffentlicht. Der Pull-Request-Check in «CI» prüft zusätzlich `npm test` und veröffentlicht nicht.

Nach dem Push dauert das meist wenige Minuten. Die ausgelieferte Kopie kann danach noch etwa eine Minute hinter dem grünen Deploy-Lauf liegen.

Wenn die Seite fehlt oder alt bleibt:

1. Im Reiter Actions den Lauf «Deploy» öffnen. Ein roter Smoke-Test oder Build stoppt die Veröffentlichung. «CI» allein aktualisiert die Seite nicht.
2. GitHub Pages muss als Quelle «GitHub Actions» verwenden. Klickpfad: Repository → Settings → Pages → Build and deployment → Source → GitHub Actions. Direkte Adresse: https://github.com/GoldmanNadin/Swiss-Military-Game-/settings/pages
3. Die Adresse oben genau so öffnen, inklusive des Repository-Namens `Swiss-Military-Game-`, und die Seite hart neu laden.

## Audio

Platzhalterklänge und der vorgeschlagene Speicher-Schlüssel stehen in `docs/audio.md`. Ton startet erst nach der ersten Taste oder dem ersten Klick. Der Smoke-Test macht keine Eingabe.

## Schiessstand im Browser

`npm run test:smoke` enthält zusätzlich `tests/mission-schiessstand.spec.js`. Dafür lädt der Test die Seite mit `?e2e=1`. Nur dann legt `src/e2e-hook.js` den Event-Bus und die Spielerposition auf `window.__alpenwacht` (`on`, `emit`, `position`). Ohne den Parameter, also im normalen Spiel und auf GitHub Pages, bleibt diese Variable undefiniert. Der Test startet die Mission mit `ui:mission-start`, geht Einweisung und beide Schiessphasen durch und erwartet `mission:completed` mit `bestanden`, `punkte` und `treffer`. Ein zweiter Test bricht die Einweisung über «Einsatz neu starten» ab und erwartet `mission:aborted`.

## Menü, Tutorial und Einstellungen im Browser

`tests/menue-tutorial.spec.js` läuft mit `npm run test:smoke` und `?e2e=1`. Das Tutorial startet aus dem Hauptmenü und durchläuft alle sieben Schritte. Nach «Tutorial beginnen» läuft die Figur mit W, ohne einen weiteren Klick ins Bild. Danach muss genau ein `mission:completed` kommen; Taste E beim Ausbilder öffnet die Schiessstand-Einweisung. Escape öffnet das Pause-Menü, löst die Mauserfassung und hält die Figur an; «Fortsetzen» gibt die Bewegung zurück. Ein weiterer Test prüft, dass Pause, Einstellungen, Briefing und Auswertung die Mauserfassung lösen und ihre Buttons ohne erzwungenen Klick erreichbar sind. Die Lautstärke wird geändert und muss nach `page.reload()` in der Oberfläche und unter `alpenwacht:einstellungen` gleich bleiben.

## Treffer-Regression

`npm test` führt auch `test/schiessstand-regression.test.js` aus. Der Aufbau des Stands liegt in `fixtures/schiessstand-range.js`. Auf 10, 25 und 50 m, in der Ego- und in der Third-Person-Perspektive, muss ein Schuss mit Fadenkreuz auf der Scheibenmitte das Zentrum treffen. In der Third-Person-Ansicht bleibt das Fadenkreuz ohne Neigung nahe der Augenhöhe (Abweichung unter 0,25 m, vorher 0,70 m). Ein Hindernis davor ergibt `shot:missed` und kein `hit:confirmed`. Jedes `shotId` hat genau ein Ergebnis. Der Test nutzt den vorhandenen Raycast ohne WebGL. CI führt `npm test` vor dem Produktionsbuild aus. Der Schussweg ist in [waffe-kamera.md](waffe-kamera.md) beschrieben.

```bash
npm test
```
