# Audio

Platzhalterklänge über die Web Audio API, ohne Audiodateien und ohne Lizenzfragen. Der AudioContext entsteht erst nach der ersten Eingabe (`pointerdown`, `keydown` oder `click`) und wird dann fortgesetzt. Vorher passiert nichts Hörbares. Der Smoke-Test löst keine Eingabe aus und darf deshalb keinen Audio-Fehler sehen.

Ereignisse auf `src/core/events.js`:

| Ereignis | Klang |
| --- | --- |
| `shot:fired` | Schuss |
| `hit:confirmed` | Treffer, kurzer Scheiben-Ping |
| `shot:missed` | Fehlschuss, Zischen und dumpfer Anschlag |
| `ui:click` | UI-Klick, sobald die Oberfläche das Ereignis sendet |

`shot:fired` gab es auf `main` nicht. `ShootingSystem.fire` sendet es einmal, sobald ein Schuss die Kadenzsperre passiert hat, noch vor Treffer oder Fehlschuss. `hit:confirmed` und `shot:missed` bleiben unverändert.

Nach der Freigabe startet leiser Bergwind: gefiltertes Rauschen in einer Schleife, langsam in Filter und Lautstärke moduliert. `startAmbience` und `stopAmbience` starten und stoppen ihn. Stummschaltung und Master-Lautstärke gelten für Wind und Effekte gemeinsam.

## Vorschlag für #7

PR #7 und ein Settings-Branch waren beim Anlegen dieses Branches nicht vorhanden. Der Adapter `src/audio/settings.js` ist die einzige Stelle, die den Schlüssel liest und schreibt.

Schlüssel: `alpenwacht.audio`

```json
{ "masterVolume": 0.8, "muted": false }
```

`masterVolume` ist eine Zahl von 0 bis 1. Werte ausserhalb werden beschnitten. `muted` ist nur dann wahr, wenn der gespeicherte Wert genau `true` ist. Fehlt der Eintrag oder ist er kein JSON, gilt die Vorgabe `{ "masterVolume": 0.8, "muted": false }`.
