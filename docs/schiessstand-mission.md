# Mission «Grundausbildung am Schiessstand» – Schnittstellen

Stand des Branches `claude/schiessstand-mission` (Issue #2, Teil von #1). Treffererkennung, Kamera und HUD stammen von GPT (#3, PR #6).

## Ablauf

| Zustand (`mission:zustand.zustand`) | Bedeutung | Weiter mit |
| --- | --- | --- |
| `bereit` | Auftrag verfügbar, Spieler geht zum Ausbilder (gelber Pfeil) | E beim Ausbilder |
| `einweisung` | Briefing in 3 Seiten: Auftrag, Sicherheit, Wertung | E / «Weiter» |
| `bereitschaft` | Rekrut bezieht Stand 3, Befehl der nächsten Phase wird angezeigt | E am Stand (nur Rolle Rekrut) |
| `schiessen` | «Feuer frei», rote Fahne oben. Phase 1: 5 Schuss ohne Zeitlimit; Phase 2: 5 Schuss in 20 s | automatisch nach 5 Schuss bzw. Zeitablauf |
| `auswertung` | Bestanden / Nicht bestanden mit Zonenübersicht | E auf der Anlage oder «Übung wiederholen» |

Rollen: Nur `shooterRole === 'Rekrut'` wird gewertet. Der Ausbilder kann die Einweisung erteilen und sieht während und nach der Übung das Schiessbüchlein (Schussliste). Geländewagen und Helikopter werden nicht gebraucht.

## Wertung (berechnet die Mission, nicht das Trefferereignis)

| Zone (`zone` in `hit:confirmed`) | Punkte |
| --- | --- |
| `Zentrum` (r ≤ 0,10 m) | 10 |
| `Innenring` (≤ 0,25 m) | 8 |
| `Aussenring` (≤ 0,42 m) | 5 |
| `Scheibenrand` (übrige Scheibe) | 2 |
| fremde Scheibe, `shot:missed`, nicht geschossen | 0 |

Bestanden: mindestens 60 von 100 Punkten **und** mindestens 7 Treffer auf der eigenen Scheibe. Unbekannte Zonen (z. B. `Ziel`) zählen als `Scheibenrand`.

Gewertet wird nur während `schiessen`, nur von Stand 3 aus (±1,4 m) und nur die erste Meldung pro `shotId` (zusätzlich zu GPTs eigenem Schutz).

## Ziele

- IDs: `schiessstand-ziel-1` … `schiessstand-ziel-5` (Bahn 1–5, 25 m). Eigene Scheibe des Spielers: `schiessstand-ziel-3`.
- Registrierung über GPTs `registerTarget(targetId, mesh, zones)` mit radialen Zonen in Scheiben-Koordinaten. `clearTargets()` im Neustart von `src.js` ist abgedeckt: `schiessstand.reset()` registriert die Scheiben neu.
- Pfosten, Nummernschilder, Zeigerkelle, Zeigerstand-Mauer, Trennwände usw. sind gewöhnliche Meshes und blockieren Schüsse.
- Die Zielmarkierung (gelber Pfeil/Ring) liegt auf Layer 1 und wird von Raycasts (Treffer, Kamerakollision) ignoriert.

## Ereignisse

Konsumiert (über `src/core/events.js`):

- `hit:confirmed` { shotId, targetId, shooterRole, zone, hitPoint, distance, timestamp } – Trefferbild an der Scheibe (Loch, Zeiger, Zeigerkelle in Zonenfarbe, Zone leuchtet kurz) und Wertung. `shooterRole: 'KI-Rekrut'` (Ausbilder-Übung) zeichnet nur das Trefferbild und wird nicht gewertet.
- `shot:missed` { shotId, shooterRole, timestamp }
- `ui:mission-start` { missionId: 'schiessstand' } – setzt die Übung zurück (bricht eine laufende ab) und zeigt den Auftrag.

Gesendet:

- `mission:zustand` { missionId, zustand, phase, feuerFrei, eigeneScheibe, verbleibend, restzeit, ergebnis } bei jeder Zustandsänderung.
- `mission:completed` { missionId, bestanden, punkte, maxPunkte, treffer, schuss, ergebnis } beim Erreichen der Auswertung (bestanden oder nicht).
- `mission:aborted` { missionId, grund, zustand } wenn eine laufende Übung (Einweisung bis Schiessen) durch «Einsatz neu starten» (`grund: 'neustart'`) oder einen erneuten `ui:mission-start` (`grund: 'neu_gestartet'`) abgebrochen wird.

## Gewehrmodell und Kamera

`createRifleModel()` aus `src/assets/gewehr.js` liefert eine `THREE.Group` in Metern (ca. 1,0 m lang): Lauf nach −Z, oben +Y, Ursprung auf der Seelenachse über dem Pistolengriff. Ankerpunkte in `userData.anker`: `muendung`, `korn`, `diopter`, `schusshand`, `stuetzhand`, `kolben`.

Die Ego-Ansicht hängt dieses Modell an die Kamera. In der Third-Person-Ansicht trägt die Figur dasselbe Modell. Haltung, Fadenkreuz und Schussstrahl stehen in [waffe-kamera.md](waffe-kamera.md). Am Modell selbst ändert sich der Stil nicht.

## Prüfen

```bash
npm ci
npm test            # u. a. test/schiessstand-logik.test.js (Ablauf, Duplikate, Zeitlimit, Wertung)
npm run build
npm run test:smoke
npm run dev         # Rolle Rekrut → zum Schiessstand östlich der Strasse → E beim Ausbilder …
```
