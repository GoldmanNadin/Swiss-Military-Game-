# Ziele und Figuren

Konzept 08, Issue #24. Trainingsziel, verbündete Figur und Gegner sind im Bild unterscheidbar. Eine Trefferreaktion ist sichtbar und nicht nur ein Punktestand. Kein Blut.

## Drei Arten

| Art | Wo | Aussehen | Bewegung | Treffer |
| --- | --- | --- | --- | --- |
| Training | Klappziel an der Zufahrt zum Schiessstand, `training-klappziel-1` | Scheibe mit Ringen | steht | Scheibe fällt nach vorn |
| Verbündet | vier Rekruten vor der Kaserne, `kaserne-rekrut-1` … `4` | Tarnuniform, helles Armband, Lampe über dem Kopf | ruhiges Pendeln | geht in Deckung, Meldung «Eigenes Feuer» |
| Gegner | zwei Posten an der Nordstrasse, `pass-gegner-1` und `2` | dunklere Uniform, kein Armband | kurze Patrouille | Zustand «getroffen», geht in Deckung |

Die Lampe ist die Zustandsanzeige: hell bereit, grün ausgebildet, sandfarben Deckung, grau getroffen. Mit E bildet der Ausbilder einen bereiten Rekruten in der Nähe aus. Ein bereits getroffener Rekrut lässt sich nicht ausbilden.

Die fünf Wertungsscheiben `schiessstand-ziel-1` … `5` bleiben fest. Sie kippen nicht, damit Folgeschüsse dieselbe Fläche treffen. Das Klappziel ist ein zusätzliches Trainingsziel und zählt nicht in die Schiessstand-Wertung.

## KI-Rekruten der Ausbilder-Übung

Die drei KI-Rekruten sind Soldatenfiguren mit Armband. Ohne laufende Übung stehen sie neben den Standmarkierungen 2, 3 und 4, nicht auf der Schusslinie. «Stellung beziehen» holt sie auf die Markierung. Sie bleiben sichtbar.

## Ereignisse

Die Darstellung hört auf `hit:confirmed` und `shot:missed` und registriert die eigenen Meshes mit `registerTarget`. Ein Fehlschuss und eine fremde `targetId` ändern nichts. Dieselbe `shotId` und ein zweiter Treffer auf ein bereits reagierendes Ziel bleiben ohne weitere Pose.

## Test

```bash
npm test
```

`test/ziel-reaktion-logik.test.js` prüft die drei Profile, die drei Reaktionen und einen Raycast auf Scheibe, Verbündeten und Gegner.
