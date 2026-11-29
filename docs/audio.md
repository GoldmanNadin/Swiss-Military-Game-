# Audio

Platzhalterklänge über die Web Audio API, ohne Audiodateien und ohne Lizenzfragen. Der AudioContext entsteht erst nach der ersten Eingabe (`pointerdown`, `keydown` oder `click`) und wird dann fortgesetzt. Vorher passiert nichts Hörbares. Der Smoke-Test löst keine Eingabe aus und darf deshalb keinen Audio-Fehler sehen.

Ereignisse auf `src/core/events.js`:

| Ereignis | Klang |
| --- | --- |
| `shot:fired` | Schuss |
| `hit:confirmed` | Treffer, kurzer Scheiben-Ping |
| `shot:missed` | Fehlschuss, Zischen und dumpfer Anschlag |
| `ui:click` | UI-Klick bei Menü-Schaltflächen |
| `settings:changed` | Master-Lautstärke und Stummschaltung live übernehmen |

`shot:fired` gab es auf `main` nicht. `ShootingSystem.fire` sendet es einmal, sobald ein Schuss die Kadenzsperre passiert hat, noch vor Treffer oder Fehlschuss. `hit:confirmed` und `shot:missed` bleiben unverändert.

Nach der Freigabe startet leiser Bergwind: gefiltertes Rauschen in einer Schleife, langsam in Filter und Lautstärke moduliert. `startAmbience` und `stopAmbience` starten und stoppen ihn. Stummschaltung und Master-Lautstärke gelten für Wind und Effekte gemeinsam.

## Gemeinsame Einstellungen

Massgeblich ist `src/ui/settings.js` mit dem Schlüssel
`alpenwacht:einstellungen`. Das UI speichert `volume` von 0 bis 100 und
`muted`; der Audio-Adapter rechnet die Lautstärke auf 0 bis 1 um. Nach dem
Speichern meldet `settings:changed` die vollständigen UI-Einstellungen, sodass
der AudioManager seine Verstärkung ohne Neuladen aktualisiert.

Der frühere Schlüssel `alpenwacht.audio` wird nur dann einmalig gelesen, wenn
noch keine gemeinsamen UI-Einstellungen existieren:

```json
{ "masterVolume": 0.8, "muted": false }
```

Nach erfolgreicher Migration wird der alte Schlüssel entfernt. Neue Werte
werden ausschliesslich unter `alpenwacht:einstellungen` gespeichert.
