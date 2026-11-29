# Waffe und Kamera

Ego-Ansicht, Third-Person-Ansicht und der Schuss teilen sich eine Ziellinie. Die Ereignisse aus `src/core/events.js` (`shot:fired`, `hit:confirmed`, `shot:missed`) und `registerTarget` bleiben unverändert. Pointer Lock folgt weiter `src/ui/overlay.js`: ein offenes Menü löst die Sperre, das Schliessen aktiviert sie nicht von selbst.

## Ego-Ansicht

`createRifleModel()` aus `src/assets/gewehr.js` hängt an der Kamera, mit einfachen Händen an den Ankern `schusshand` und `stuetzhand`. Die eigene Figur ist ausgeblendet, damit sie die Sicht nicht verdeckt.

- Ohne Zieltaste liegt das Gewehr tief rechts (Hüftanschlag).
- Die rechte Maustaste führt es in den Anschlag: Diopter und Korn liegen auf der Sichtachse.
- `V` wechselt die Perspektive. Der Rückstoss schiebt die Waffe kurz zurück und hebt den Blick.

## Third-Person-Ansicht

Die Kamera ist eine Schulterkamera: rechts neben der Figur, etwa 3,1 m dahinter und 0,18 m über der Augenhöhe (1,65 m). Beim Zielen rückt sie auf etwa 2,1 m heran. Vorher sass sie 0,7 m höher und 6,5 m weiter hinten, deshalb lag das Fadenkreuz ohne Neigung über einer Scheibe in Augenhöhe. Die verbleibende Höhe bleibt unter 0,25 m.

Sichtbar ist Claudes Soldatenfigur mit dem Gewehr im Anschlag, die Blickneigung mitgehend. Das quer vor dem Körper getragene Gewehr wäre von hinten verdeckt. Die rechte Maustaste führt in der Ego-Ansicht ins Visier und holt die Schulterkamera heran. Die logische Position für Bewegung und Missionsprüfungen bleibt `player.position`.

## Schuss

Der Zielpunkt ist der erste Treffer der Kameramitte (Layer 0, Figur und Kamera ausgenommen). Der Schuss startet an der Mündung der gerade sichtbaren Waffe und läuft zu diesem Punkt. So trifft er dort, wo das Fadenkreuz hinzeigt, auch wenn die Mündung nicht auf der Kameramitte liegt. Ein Hindernis auf diesem Weg blockiert den Treffer. Ohne Mündungsangabe bleibt das bisherige Verhalten: der Strahl kommt aus der Kameramitte.

## Prüfen

```bash
npm test
```

`test/schiessstand-regression.test.js` prüft Ego und Third-Person auf 10, 25 und 50 m, inklusive Hindernis, Anschlag und der Augenhöhe ohne Neigung. `test/infantry-visual.test.js` prüft, dass der Anschlag nach vorn zeigt und das Gewehr rechts bleibt.
