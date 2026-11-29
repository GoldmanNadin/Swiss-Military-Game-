# Tutorial «Grundausbildung Rekrut» (Issue #12)

Das Tutorial bringt dem Rekruten die Grundsteuerung bei und führt ihn danach zum
Schiessstand, wo die Mission aus #2 beginnt («Drücke E beim Ausbilder»).

## Start und Abschluss

| Ereignis | Richtung | Payload |
| --- | --- | --- |
| `ui:mission-start` | ein | `{ missionId: 'tutorial' }` startet (bzw. startet neu). Eine andere `missionId` bricht ein laufendes Tutorial ab. |
| `ui:return-to-menu` | ein | bricht ein laufendes Tutorial ab (`grund: 'menue'`). |
| `shot:fired` | ein | erfüllt den Schritt «Schiessen». |
| `mission:zustand` | aus | `{ missionId: 'tutorial', zustand, schritt, erledigt, gesamt, laeuft }` bei jeder Änderung. |
| `mission:completed` | aus | `{ missionId: 'tutorial', bestanden: true, punkte, maxPunkte, treffer: null, schuss: null, ergebnis: { schritte, dauerSekunden } }` – gleiches Format wie beim Schiessstand; `punkte`/`maxPunkte` sind erledigte/gesamte Schritte. |
| `mission:aborted` | aus | `{ missionId: 'tutorial', grund, zustand }` mit `grund` = `uebersprungen`, `neustart`, `menue`, `andere_mission` oder `neu_gestartet`. |

Das Hauptmenü muss nur `emit('ui:mission-start', { missionId: 'tutorial' })` senden.
Zustände: `inaktiv` → `briefing` → `schritte` → `abgeschlossen`.

## Schritte

| # | Schritt | Taste | Erkennung |
| --- | --- | --- | --- |
| 1 | Bewegen | W A S D | Spieler erreicht den Wegpunkt auf der Strasse (0, 26), Radius 2.5 m |
| 2 | Umschauen | Klick + Maus | Blickrichtung der Kamera dreht sich insgesamt um ≥ 1.2 rad |
| 3 | Zielen | Rechte Maustaste | `pointerdown` mit `button === 2` |
| 4 | Schiessen | Linke Maustaste | `shot:fired` |
| 5 | Perspektive | V | `keydown` `KeyV` |
| 6 | Pause | Esc | Freigabe der Mauserfassung (`pointerlockchange`) oder `keydown` `Escape` |
| 7 | Zum Schiessstand | Markierung | Spieler ist ≤ 4 m beim Ausbilder (gleicher Radius wie in der Schiessstand-Mission) |

Nur die Aktion des aktuellen Schritts zählt; Schritte werden nicht vorgezogen. Gezählt wird
nur in der Rolle «Rekrut», sonst zeigt die Karte einen Hinweis zum Rollenwechsel.
Das Tutorial beobachtet Eingaben nur – Steuerung, Kamera und Menü bleiben unverändert.
Während das Tutorial läuft, blendet die Schiessstand-Mission ihre eigene Markierung aus.

## Wiederverwendbare Zielmarkierung

`src/mission/zielmarkierung.js` – genutzt von Tutorial und Schiessstand:

```js
import { createZielmarkierung } from './zielmarkierung.js';
const markierung = createZielmarkierung({ scene, camera, farbe: 0xe9d58b });
markierung.setZiel({ x: 17.2, z: -9.6 }, { label: 'Schiessstand', ring: true }); // null blendet aus
markierung.update(dt, player.position); // pro Frame
```

- Schwebender, drehender Pfeil mit Bodenring auf Ebene 1 (`EBENE_MARKIERUNG`); Raycasts
  für Treffer und Kamerakollision ignorieren ihn.
- Mit `label` erscheint eine Bildschirm-Beschriftung «Label · 42 m». Ist das Ziel ausserhalb
  des Sichtfelds, bleibt sie am Bildrand und zeigt mit ◂/▸ die Richtung.

## Dateien

- `src/mission/tutorial-logik.js` – reine Schrittfolge (in Node getestet: `test/tutorial-logik.test.js`)
- `src/mission/tutorial.js` – Eingabeerkennung, Ereignisse, Markierung
- `src/mission/tutorial-panel.js`, `tutorial.css` – Karte mit Briefing, Schritt, Taste und Fortschritt
- `src/mission/zielmarkierung.js`, `zielmarkierung.css` – Zielmarkierung
- `src.js` – Import, `initTutorial`, `tutorial.reset()` im Neustart, `tutorial.update()` pro Frame
