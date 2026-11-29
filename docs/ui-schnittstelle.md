# UI-Schnittstelle für Missionen

Das Hauptmenü kennt keine Missionszustände. Es kommuniziert ausschliesslich über
den gemeinsamen Event-Bus in `src/core/events.js`.

## Ereignisse

- `ui:mission-start` mit `{ missionId: 'schiessstand' }`: Wird ausgelöst, wenn
  im Hauptmenü **Training** gewählt wird. Die Missionslogik kann dieses Ereignis
  abonnieren und die Grundausbildung starten.
- `ui:return-to-menu` ohne Payload: Wird ausgelöst, wenn eine laufende Sitzung
  über das Pausemenü geordnet verlassen wird. Die Missionslogik kann daraufhin
  ihren Zustand aufräumen oder pausieren.
- `ui:click` ohne Payload: Wird bei jeder Schaltfläche innerhalb der Menüs
  ausgelöst und vom AudioManager für die Klick-Rückmeldung verwendet.
- `settings:changed` mit den vollständigen UI-Einstellungen: Wird nach jedem
  Speichern ausgelöst, damit Audio und weitere Systeme Änderungen live
  übernehmen können.

Das UI bewertet keine Mission und setzt keine Missionsphase. Bis die
Schiessstand-Mission integriert ist, schliesst **Training** lediglich das Menü
und startet die bestehende Spielansicht.
