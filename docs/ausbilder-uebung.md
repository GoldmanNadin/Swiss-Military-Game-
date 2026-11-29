# Ausbilder-Übung «Übung leiten und auswerten» (Issue #15)

Die Rolle Ausbilder spielt anders als der Rekrut: sie leitet am Schiessstand eine
Übung für drei KI-Rekruten, gibt Befehle und wertet den Lernfortschritt aus.
Konzeptpunkt 11, Abnahme «Ausbilder führt eine Übung durch».

## Start

Im Hauptmenü **Ausbilder-Übung** wählen. Das sendet

`ui:mission-start` mit `{ missionId: 'ausbilder-uebung' }`.

Eine laufende Übung wird dabei abgebrochen (`grund: 'neu_gestartet'`) und neu
gestartet. Die Spielfigur wechselt auf die Rolle Ausbilder. `ui:return-to-menu`
bricht eine laufende Übung ab (`grund: 'menue'`). Ein anderer `missionId` bricht
sie ebenfalls ab (`grund: 'andere_mission'`).

## Befehle

Nur auf der Schiessanlage und nur als Ausbilder. Der gelbe Pfeil
(`src/mission/zielmarkierung.js`) führt hin.

| Taste | Befehl | Wirkung |
| --- | --- | --- |
| Z | Stellung beziehen | Rekruten 1–3 gehen an die Stände 2, 3 und 4 |
| F | Feuer frei | Serie à 5 Schuss auf die eigene Scheibe, rote Fahne oben |
| X | Feuer einstellen | Serie endet, nicht abgegebene Schüsse zählen 0 Punkte |
| E | Einweisung / Wiederholen | Briefing bestätigen, nach der Auswertung neu starten |

Die Scheiben sind dieselben wie in der Grundausbildung (`schiessstand-ziel-2` bis
`schiessstand-ziel-4`) und über `registerTarget` angebunden. Die KI schiesst per
Raycast; Treffer laufen als `hit:confirmed`, Fehlschüsse als `shot:missed`,
jeweils mit `shooterRole: 'KI-Rekrut'`. Der Schiessstand zeichnet das Trefferbild,
wertet diese Schüsse aber nicht.

## Lernfortschritt

Drei Durchgänge. Die Trefferquote steigt je Rekrut, später liegen die Treffer
zusätzlich in engeren Zonen (dieselbe Punktetabelle wie am Schiessstand):

| Rekrut | Durchgang 1 | Durchgang 2 | Durchgang 3 |
| --- | --- | --- | --- |
| Rekrut 1 | 2/5 | 3/5 | 4/5 |
| Rekrut 2 | 1/5 | 2/5 | 4/5 |
| Rekrut 3 | 2/5 | 3/5 | 4/5 |

Die Ausbildungsübersicht zeigt pro Rekrut Treffer, Punkte, die Quoten der
Durchgänge und «bestanden» oder «nicht bestanden».

Bestanden je Rekrut: im letzten Durchgang mindestens 60 Prozent Treffer und
insgesamt mindestens 40 Punkte. Die Übung ist bestanden, wenn alle drei bestehen.

## Ereignisse

Gesendet, im gleichen Format wie der Schiessstand:

- `mission:zustand` `{ missionId, zustand, durchgang, befehl, feuerFrei, laeuft, aktiv, rekruten }`
- `mission:completed` `{ missionId, bestanden, punkte, maxPunkte, treffer, schuss, ergebnis }`
- `mission:aborted` `{ missionId, grund, zustand }`

Zustände: `inaktiv` → `briefing` → `befehl` → `schiessen` → … → `auswertung`.

Briefing und Auswertung öffnen das Overlay `ausbilder-dialog`
(`openUiOverlay` / `closeUiOverlay`). Dadurch wird der Mausblick gelöst und die
Schaltflächen sind mit der Maus bedienbar. Schliessen aktiviert den Mausblick
nicht von selbst.

## Prüfen

```bash
npm test            # test/ausbilder-uebung-logik.test.js
npm run build
npm run dev         # Hauptmenü → Ausbilder-Übung
```
