# Ein- und Aussteigen

Geländewagen und Helikopter stehen in der Welt. Die Rolle wechselt nicht mehr per Tastendruck in ein Fahrzeug, sondern nur noch am Fahrzeug selbst. `src/core/events.js` erhält dafür zwei Ereignisse. Pointer Lock bleibt bei `src/ui/overlay.js`: Einsteigen löst die Maus, Aussteigen sperrt sie nicht von selbst.

## Bedienung

- Zu Fuss, nahe am Fahrzeug: Hinweis **F: Einsteigen**. Auf der Schiessanlage während der Ausbilder-Übung bleibt **F** der Befehl «Feuer frei»; dort steht kein Fahrzeug in Reichweite.
- Im Geländewagen ist Aussteigen nur im Stillstand möglich. Sonst erscheint **Zum Aussteigen anhalten**.
- Im Helikopter gilt dasselbe, zusätzlich muss er am Boden sein. In der Luft erscheint **Zum Aussteigen zuerst landen**. `F` senkt den Helikopter weiter, solange er nicht gelandet ist.
- Ist neben dem Fahrzeug kein Platz frei, erscheint **Kein freier Platz zum Aussteigen**. Geprüft werden rechte Seite, linke Seite, Heck, Front und weiter aussen liegende Punkte. Der erste freie Punkt wird genommen.
- Nach dem Ausstieg steht die Figur an diesem Punkt, das Fahrzeug bleibt dort stehen. Die vorherige Infanterierolle (Rekrut oder Ausbilder) bleibt erhalten.

## Ereignisse

- `vehicle:entered` mit `{ vehicleId, typ }`
- `vehicle:exited` mit `{ vehicleId, typ }`

`typ` ist `fahrzeug` oder `helikopter`. `vehicleId` ist `gelaendewagen-1` oder `helikopter-1`. Missionen können die Ereignisse später für Transport oder Aufklärung nutzen. Das UI wertet sie nicht.

## Prüfen

```bash
npm test
```

`test/vehicle-boarding.test.js` prüft Reichweite, Stillstand, Landung und freie Ausstiegspunkte ohne WebGL.
