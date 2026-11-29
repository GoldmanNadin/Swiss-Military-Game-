# UI-Schnittstelle für Missionen

Das Hauptmenü kennt keine Missionszustände. Es kommuniziert ausschliesslich über
den gemeinsamen Event-Bus in `src/core/events.js`.

## Ereignisse

- `ui:mission-start` mit `{ missionId: 'schiessstand' }`,
  `{ missionId: 'tutorial' }` oder `{ missionId: 'ausbilder-uebung' }`:
  Wird ausgelöst, wenn im Hauptmenü **Schiessstand**, **Tutorial** bzw.
  **Ausbilder-Übung** gewählt wird.
- `ui:return-to-menu` ohne Payload: Wird ausgelöst, wenn eine laufende Sitzung
  über das Pausemenü geordnet verlassen wird. Die Missionslogik kann daraufhin
  ihren Zustand aufräumen oder pausieren.
- `ui:click` ohne Payload: Wird bei jeder Schaltfläche innerhalb der Menüs
  ausgelöst und vom AudioManager für die Klick-Rückmeldung verwendet.
- `settings:changed` mit den vollständigen UI-Einstellungen: Wird nach jedem
  Speichern ausgelöst, damit Audio und weitere Systeme Änderungen live
  übernehmen können.
- `ui:overlay-open` mit `{ id }`: Ein bedienbares Menü, Briefing oder eine
  Auswertung ist sichtbar. Die zentrale Sperre in `src/ui/overlay.js` löst
  sofort `document.exitPointerLock()` aus.
- `ui:overlay-close` mit `{ id }`: Das UI-Element wurde geschlossen. Dadurch
  wird Pointer Lock bewusst **nicht** automatisch aktiviert; die erneute
  Sperre erfolgt erst durch einen Klick beim Zurückkehren ins Spiel.
- `vehicle:entered` mit `{ vehicleId, typ }`: Die Figur ist in ein stehendes
  Fahrzeug oder einen gelandeten Helikopter gestiegen. `typ` ist `fahrzeug`
  oder `helikopter`.
- `vehicle:exited` mit `{ vehicleId, typ }`: Die Figur ist an einem freien
  Platz wieder ausgestiegen. Einzelheiten in
  [ein-aussteigen.md](ein-aussteigen.md).

Das UI bewertet keine Mission und setzt keine Missionsphase. Die Missionslogik
sendet `mission:completed` bzw. `mission:aborted`; das UI zeigt daraufhin einen
Missionsbericht. Technische Abbrüche beim Wechsel oder Neustart
(`neu_gestartet`, `andere_mission`, `menue`) öffnen keinen zusätzlichen Dialog.

Menüansichten verwenden die Overlay-Ereignisse ebenso wie das
Schiessstand-Briefing, dessen Auswertung, das Tutorial-Briefing und der
Dialog der Ausbilder-Übung (`ausbilder-dialog`). Mehrere
gleichzeitig sichtbare Overlays werden getrennt verfolgt, damit das Schliessen
eines Elements nicht versehentlich den Mausblick eines anderen aktiviert.

Gewehr, Ego-Ansicht und das Fadenkreuz der Third-Person-Ansicht stehen in
[waffe-kamera.md](waffe-kamera.md). Ein- und Aussteigen mit `vehicle:entered`
und `vehicle:exited` steht in [ein-aussteigen.md](ein-aussteigen.md). Die
Overlay-Regeln oben gelten dafür unverändert.
