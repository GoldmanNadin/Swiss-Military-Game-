> Unveränderte Markdown-Fassung von docs/Alpenwacht-Konzept-und-Testfeedback.docx. Quelle der Wahrheit ist das Original.

# ALPENWACHT

## Neutralität & Kooperation

Spielkonzept, Prototyp-Feedback und Anforderungen für das Entwicklungsteam

Version 1.1 | Stand: 29. November 2026 | Zielplattform: Browser (3D)

Zweck: Gemeinsame Arbeitsgrundlage für Game Design, Programmierung, 3D-Art, UI/UX, Audio und Qualitätssicherung. Dieses Dokument führt das ursprüngliche Konzept und das Feedback aus dem ersten Spieltest zusammen.

Status: Der erste Browser-Prototyp wurde vom Auftraggeber getestet und als grundsätzlich funktionsfähig beurteilt. Er dient als technischer Machbarkeitsnachweis. Die nachfolgenden Anforderungen beschreiben den gewünschten Ausbau und sind keine Bestätigung bereits umgesetzter Funktionen.

Leseführung: 1–3 Spielvision und Rollen · 4 vollständiges Testfeedback mit Abnahmekriterien · 5 Bedienung und Navigation · 6 Entwicklungsplan · 7 Qualitätssicherung · Anhang ursprüngliches Konzept.

## 1. Spielvision und Rahmen

Alpenwacht ist ein taktisches 3D-Militärspiel mit Simulations- und Ausbildungselementen in den Schweizer Alpen. Spieler übernehmen selbst Aufgaben als Rekrut, Infanterist, Ausbilder, Fahrzeugführer oder Pilot. Der Wechsel zwischen diesen Tätigkeiten soll unterschiedliche Spielweisen ermöglichen und innerhalb einer zusammenhängenden Spielwelt stattfinden.

Das Spiel verbindet Kasernenalltag, Rekrutenschule, Grenzschutz, Luftraumüberwachung und internationale Kooperationsübungen mit britischen Einheiten. Schweizer Neutralität, Deeskalation und verantwortungsvolle Entscheidungen bleiben Themen des ursprünglichen Konzepts.

Ergänzter Funktionsumfang: auf Gegner schiessen, Aufklärungsflüge durchführen, bei dafür vorgesehenen Missionen Bordwaffen einsetzen, selbst die Ausbildung absolvieren, Rekruten ausbilden sowie Fahrzeuge eigenständig fahren und führen. Kampfhandlungen werden in fiktiven Szenarien dargestellt.

Gestalterisches Ziel: glaubwürdige Proportionen, Materialien, Landschaften und Bewegungen. Die Darstellung soll erwachsener und realitätsnäher wirken als die bisherige einfache Blockgrafik. Realismus bedeutet zunächst visuelle und spielerische Glaubwürdigkeit; eine vollständige technische Militärsimulation ist damit nicht festgelegt.

## 2. Spielablauf und Missionsstruktur

Der Spieler wählt im Hauptmenü einen Einsatz oder den Trainingsmodus. Ein Briefing erklärt Rolle, Ziel, Einsatzgebiet und Abschlussbedingungen. Im Einsatz zeigt die Oberfläche den nächsten sinnvollen Schritt. Nach Abschluss werden Ergebnis, Fortschritt und freigeschaltete Möglichkeiten angezeigt.

- Ausbildung: Einweisung erhalten, Übungen absolvieren, Rückmeldung erhalten und neue Fähigkeiten freischalten.
- Bodeneinsatz: Auftrag annehmen, zum Zielgebiet fahren, aussteigen und die Aufgabe zu Fuss abschliessen.
- Aufklärung: Flugauftrag annehmen, starten, markiertes Gebiet untersuchen und zur Basis zurückkehren.
- Ausbilder: Übung auswählen, Rekruten anweisen, Durchführung beobachten und Fortschritt bewerten.

Vorschlag zur Trennung: Friedensdienst und Trainingsmissionen behandeln Ausbildung, Rettung und Überwachung; fiktive Verteidigungsmissionen decken die gewünschten Kampffunktionen ab. Die genaue Kampagnenstruktur ist noch festzulegen.

## 3. Rollen und unterscheidbare Fähigkeiten

### Rekrut / Infanterist

Grundausbildung, Orientierung, Patrouillen und Einsätze zu Fuss.

Direkte Figurensteuerung, sichtbare Ausrüstung, Zielen und Interaktion; Rekruten erhalten angeleitete Übungen und Fortschritt.

### Ausbilder / Wachtmeister

Rekrutenschule leiten, Übungen starten und auswerten.

Befehle und Ausbildungsübersicht statt ausschliesslich derselben Aktionen wie beim Rekruten; sichtbare Lernfortschritte der KI.

### Fahrzeug- / Panzerführer

Transport, Geländeübungen und Sicherung von Positionen.

Fahrzeugabhängige Steuerung, Cockpit- oder Verfolgerkamera und Ein-/Aussteigen; Panzer als späterer Ausbau.

### Pilot

Aufklärung, Air Policing, Transport und Rettung; Kampfaufträge nach Missionsvorgabe.

Flugsteuerung, Höhen- und Geschwindigkeitsanzeige, Landung, Aufklärungsinteraktion und missionsabhängige Bordwaffen.

F/A-18, Super Puma sowie britisches Equipment bleiben langfristige Referenzen des Ursprungskonzepts. Ihre konkrete Umsetzung und eventuelle Nutzungsrechte für Modelle, Marken und Audio sind vor Produktion zu klären.

## 4. Testfeedback und verbindliches Verbesserungsziel

Alle 15 folgenden Punkte stammen aus dem Feedback des Auftraggebers. Anforderungen und Prüfkriterien konkretisieren dieses Feedback für das Team. Die Prioritäten sind ein Planungsvorschlag: P1 = Bedienbarkeit und Kernspiel, P2 = Atmosphäre und visuelle Qualität. Zuständigkeiten benennen Arbeitsbereiche, noch keine Personen.

### 01 · Grafik wirkt zu kindisch

Anforderung: Realitätsnähere Darstellung statt des bisherigen vereinfachten Stils. Einheitliche Proportionen, glaubwürdige Materialien, Beleuchtung und Animationen entwickeln.

Abnahme: Eine repräsentative Szene mit Figur, Fahrzeug und Umgebung wird anhand abgestimmter visueller Referenzen durch den Auftraggeber freigegeben.

Planung: P2 · 3D-Art / Art Direction

### 02 · Steuerung ist nicht klar dargestellt

Anforderung: Kontextabhängige Tastenhinweise, ein kurzes interaktives Tutorial und eine jederzeit aufrufbare Steuerungsübersicht ergänzen.

Abnahme: Beim Rollenwechsel erscheinen nur passende Hinweise. Bewegung, Zielen, Interaktion, Flugsteuerung und Perspektivwechsel sind ohne externe Anleitung auffindbar.

Planung: P1 · UI/UX / Gameplay

### 03 · Keine klaren Aufgaben

Anforderung: Missionen mit Briefing, Hauptziel, Teilschritten, Zielmarkierung und eindeutigen Erfolgs- oder Abbruchbedingungen einführen.

Abnahme: Ein neuer Spieler kann den nächsten Schritt benennen; ein vollständiger Einsatz lässt sich starten, abschliessen und auswerten.

Planung: P1 · Game Design / Missionssystem

### 04 · Schüsse fühlen sich nicht angenehm an

Anforderung: Schussgefühl durch abgestimmte Animationen, Rückmeldung, Effekte, Audio und nachvollziehbare Schussfrequenz verbessern.

Abnahme: Ein Test auf dem Schiessstand liefert sichtbare und hörbare Rückmeldung pro Schuss. Die Bedienung wird im Spieltest als kontrollierbar beurteilt.

Planung: P1 · Gameplay / Animation / Audio

### 05 · Umgebung ist zu einfach

Anforderung: Alpental mit Geländeformen, Strassen, Gebäuden, Vegetation, Beschilderung und funktionalen Orten ausgestalten.

Abnahme: Ein zusammenhängender Bereich enthält Kaserne, Schiessstand, Landeplatz und Grenzpass; Wege sind erkennbar und Gebäude bzw. Hindernisse besitzen passende Kollisionen.

Planung: P2 · Level Design / 3D-Art

### 06 · Hubschrauber ist schwer zu bedienen

Anforderung: Einsteigerfreundliche Flugsteuerung mit stabilisiertem Schweben, sanften Eingaben, klarer Höhenanzeige und Landeeinweisung entwickeln.

Abnahme: Start, kontrollierter Flug durch Wegpunkte, Schweben und Landung lassen sich nach dem Tutorial wiederholt durchführen.

Planung: P1 · Flugsteuerung / UI/UX

### 07 · Fahrzeug wirkt nicht realitätsnah

Anforderung: Blockmodell durch ein glaubwürdiges Fahrzeug mit nachvollziehbaren Proportionen, Rädern, Fenstern, Innenraumansätzen und passenden Materialien ersetzen.

Abnahme: Fahrzeugtyp ist erkennbar; Räder und Lenkung reagieren sichtbar auf Bewegung. Modell und Kollisionsform passen zusammen.

Planung: P2 · Vehicle Art / Gameplay

### 08 · Ziele sind nur Klötze

Anforderung: Im Training erkennbare Zielscheiben einsetzen; in Einsatzszenarien erkennbare Figuren mit einfachen Bewegungen und Zustandsanzeigen verwenden.

Abnahme: Trainingsziel, verbündete Figur und Gegner sind unterscheidbar. Trefferreaktionen sind sichtbar und nicht nur durch einen Punktestand erkennbar.

Planung: P2 · Character Art / KI / Animation

### 09 · Keine Sounds

Anforderung: Umgebungs-, Schritt-, Fahrzeug-, Rotor-, Schuss- und UI-Sounds sowie relevante Rückmeldungen ergänzen.

Abnahme: Audio startet nach Nutzerinteraktion zuverlässig. Lautstärke und Stummschaltung funktionieren; Motor und Rotor reagieren auf Betriebszustände.

Planung: P2 · Audio / Programmierung

### 10 · Kein Mainnavigator

Anforderung: Als Arbeitsannahme ist damit ein Hauptmenü mit klarer zentraler Navigation gemeint: Spielen, Training, Rollenübersicht, Steuerung und Einstellungen; zusätzlich Pause und Rückkehr ins Menü.

Abnahme: Alle Hauptbereiche sind erreichbar. Eine laufende Sitzung lässt sich pausieren, fortsetzen und geordnet verlassen.

Planung: P1 · UI/UX

### 11 · Rollen unterscheiden sich nicht ausreichend

Anforderung: Jeder Rolle eigene Aufgaben, Interaktionen, Anzeigen und Fortschrittsrückmeldungen geben.

Abnahme: Rekrut absolviert eine Übung, Ausbilder führt eine Übung durch, Fahrer erfüllt einen Transportauftrag und Pilot einen Aufklärungsflug.

Planung: P1 · Game Design / Gameplay

### 12 · Aussteigen aus Fahrzeugen fehlt

Anforderung: Kontextabhängiges Ein- und Aussteigen an Fahrzeugen ermöglichen. Bei ungeeigneter Lage oder Bewegung wird die Aktion verständlich verhindert.

Abnahme: Spieler steigt in ein stehendes Fahrzeug, fährt, hält an und steigt an einer freien Stelle aus; beim gelandeten Helikopter funktioniert derselbe Ablauf.

Planung: P1 · Interaktion / Physik

### 13 · Zielen und Treffer sind unzuverlässig

Anforderung: Kamera, Fadenkreuz, Schussrichtung und Trefferprüfung aufeinander abstimmen. Zielkollisionen und Hindernisse konsistent berücksichtigen.

Abnahme: Auf markierten Testdistanzen treffen mittig ausgerichtete Schüsse zuverlässig; Hindernisse blockieren Treffer. Dasselbe wird für unterstützte Perspektiven geprüft.

Planung: P1 · Gameplay / QA

### 14 · Gewehr ist nicht sichtbar

Anforderung: Ein sichtbares Waffenmodell mit passender Haltung und Animation in den vorgesehenen Infanterieperspektiven ergänzen.

Abnahme: In der Egoansicht sind Hände und Waffe sichtbar; in der Aussenansicht hält die Figur die Waffe passend. Zielen und Feuern verursachen keine auffälligen Clippingfehler.

Planung: P1 · Character Art / Animation / Kamera

### 15 · Perspektivwechsel fehlt

Anforderung: Umschaltung zwischen Ego- und Third-Person-Perspektive für Infanterie sowie Innen-/Cockpit- und Aussenansicht für Fahrzeuge vorsehen.

Abnahme: Die angezeigte Taste schaltet zuverlässig um. Kameras geraten nicht in Geometrie; Bewegung und Zielen bleiben nachvollziehbar.

Planung: P1 · Kamera / UI/UX

## 5. Bedienkonzept und grafische Oberfläche

Die Oberfläche soll Orientierung geben, ohne die Spielwelt unnötig zu verdecken. Dauerhaft sichtbar sind aktiver Auftrag, Rolle und wesentlicher Zustand. Hinweise für verfügbare Interaktionen erscheinen in der Nähe des relevanten Objekts. Einstellungen umfassen mindestens Audio, Grafik und Maus-Empfindlichkeit.

Vorgeschlagene Zielbelegung für Tastatur und Maus (noch nicht implementiert): WASD für Bewegung, Maus für Blickrichtung, linke Maustaste zum Feuern, rechte Maustaste zum Zielen, E zur Interaktion und zum Ein-/Aussteigen, V zum Perspektivwechsel, Esc für Pause. Für Fluggeräte werden Steigen/Sinken und weitere Eingaben gesondert im Tutorial erklärt. Die endgültige Belegung muss Konflikte zwischen Rollen vermeiden und im Spiel angezeigt werden.

Der Begriff „Mainnavigator“ wird hier als Hauptmenü verstanden. Falls zusätzlich eine Karten- oder Wegnavigation gemeint ist, wird diese als separate Funktion konkretisiert. Zielmarkierungen und Wegpunkte sind unabhängig davon Bestandteil der Missionsanforderungen.

## 6. Priorisierte Entwicklungsroadmap

### Meilenstein A – Verständlicher Spielstart

Hauptmenü, Pause, Steuerungsübersicht, Tutorial und eine klar geführte Trainingsmission. Abschluss: Ein neuer Spieler kann ohne mündliche Hilfe einen Auftrag beginnen und beenden.

### Meilenstein B – Verlässliches Kernspiel

Ziel- und Trefferprüfung, sichtbare Waffe, Perspektivwechsel, grundlegende Schussrückmeldung und Rolleninteraktionen. Abschluss: Wiederholbare Tests am Schiessstand und ein spielbarer Rollenauftrag je Rolle.

### Meilenstein C – Fahrzeuge und Fliegen

Ein-/Aussteigen, kontrollierbares Fahrverhalten, stabilisierter Helikopter, Kameraansichten und ein vollständiger Aufklärungsauftrag. Abschluss: Durchgängiger Ablauf zu Fuss → Fahrzeug → zu Fuss sowie Start → Aufklärung → Landung.

### Meilenstein D – Glaubwürdige Präsentation

Repräsentative Landschaft, überarbeitete Figuren und Fahrzeuge, Animationen, Soundkulisse und konsistente UI. Erste Stilreferenzen parallel zu Meilenstein A abstimmen. Abschluss: Visuelle Freigabe einer spielbaren Musterszene.

### Späterer Ausbau

Weitere Missionen, Rekrutenfortschritt, Moral, diplomatische Entscheidungen, Neutralitäts-Barometer, britische Kooperationsübungen, zusätzliche Fahrzeuge und Jets. Diese Inhalte folgen auf ein belastbares Kernspiel.

Keine festen Liefertermine oder Personalzusagen sind mit dieser Reihenfolge verbunden. Aufwand, Verantwortliche und technische Abhängigkeiten werden durch das Team nach Sichtung des Prototyps geschätzt.

## 7. Qualitätssicherung und Abnahme

- Funktion: Alle Rollenaufträge und die in Abschnitt 4 genannten Abnahmekriterien nachvollziehbar testen und Ergebnisse protokollieren.
- Bedienbarkeit: Neue Testpersonen ohne externe Erklärung spielen lassen; Verständnisprobleme, Fehlbedienungen und Rückmeldungen erfassen.
- Browser: Zielbrowser und Referenzhardware festlegen. Darstellung, Eingabe, Audiofreigabe und Fenstergrössen auf dieser Matrix prüfen.
- Leistung: Messbares Ziel für Bildrate und Ladezeit auf vereinbarter Referenzhardware festlegen; realistischere Assets durch geeignete Detailstufen und Texturgrössen begrenzen.
- Regression: Neustart, Pause, Rollenwechsel, Ein-/Aussteigen und Perspektivwechsel nach Änderungen erneut testen.
- Freigabe: Anforderungen nicht allein anhand von Screenshots abschliessen. Spielbarer Stand und dokumentierte Prüfergebnisse bilden die Grundlage der Abnahme.

Offene Entscheidungen: konkrete visuelle Referenzen, endgültige Tastaturbelegung, Umfang der Fahrzeug-Innenräume, Zielhardware, unterstützte Browser und langfristiger Realismusgrad. Ein Mehrspielermodus wurde bisher nicht verbindlich vereinbart.

## Anhang – Ursprüngliches Konzept

Die folgenden Inhalte stammen aus dem ursprünglichen Word-Dokument. Die vorstehenden Kapitel ergänzen und konkretisieren sie um den Browser-Prototyp und das aktuelle Testfeedback. Die ursprüngliche Roadmap ist als Ausgangsstand zu lesen; für die nächste Iteration gilt der Vorschlag in Abschnitt 6.

| GAME DESIGN DOCUMENT (KONZEPT)<br>ALPENWACHT: NEUTRALITÄT & KOOPERATION<br>Taktische Militär-Simulation & Rollenwechsel-Spiel in den Schweizer Alpen |
| --- |

1. Spielidee & Vision

In diesem taktischen Simulations- und Managementspiel schlüpft der Spieler in die Rolle eines Angehörigen der Schweizer Armee. Das oberste Gebot ist die Wahrung der Schweizer Neutralität unter anspruchsvollen geopolitischen Bedingungen. Der Spieler verbindet den Alltag auf dem Kasernenhof mit der Überwachung der Alpenpässe, technischen Übungen und internationalen Kooperationsmanövern mit britischen Einheiten.

| Die 3 Säulen des Gameplays:<br>• Grenzschutz & Luftraumüberwachung: Kontrolle von Alpenpässen, Funkwarnungen und Abdrängen unerlaubter Grenzübertritte.<br>• Rekrutenschule (RS) & Übungen: Ausbildung neuer Rekruten in Taktik, Orientierung, Fahrzeugführung und Zielübungen.<br>• Internationale Kooperation: Gemeinsame Manöver und Logistik-Übungen mit britischen Partnerverbänden unter Wahrung der Neutralität. |
| --- |

2. Das Rollenwechsel-System

Ein zentrales Feature des Spiels ist der nahtlose Wechsel zwischen verschiedenen Truppengattungen und Aufgabenbereichen per Knopfdruck, um Missionen aus unterschiedlichen Perspektiven zu steuern:

| Rolle | Hauptaufgaben | Gameplay-Fokus |
| --- | --- | --- |
| Rekrut / Infanterist | Patrouillen an Grenzübergängen, Orientierungsmärsche, Zielübungen auf dem Schiessstand. | First-/Third-Person-Steuerung, Ausdauer- und Ausrüstungsmanagement. |
| Ausbilder (Wachtmeister) | Leitung der Rekrutenschule, Bewertung von Übungen, Planung von Taktik-Parcours. | Management, Truppenmoral steigern, KI-Fähigkeiten der Rekruten verbessern. |
| Panzerführer | Steuerung von Schützen- und Kampfpanzern bei Geländeübungen und Grenzblockaden. | Fahrzeugphysik, Gelände-Navigation im Gebirge, Sicherung von Schlüsselpositionen. |
| Pilot (Luftwaffe) | Air Policing (Abfangen und Eskortieren von Luftraumverletzern) sowie Helikopter-Logistik. | Flugsteuerung (F/A-18 & Super Puma), Funkkommunikation, Rettungs- und Transportflüge. |

3. Neutralität & Kooperation mit den Briten

Neutralitäts-Barometer: Jede Entscheidung an der Grenze beeinflusst das diplomatische Gleichgewicht. Deeskalation, korrekte Funkprotokolle und das Abdrängen von Eindringlingen ohne Eskalation sichern die Stabilität.

Britische Partnerübungen: Regelmässige gemeinsame Gebirgs- und Luftwaffenmanöver mit britischen Einheiten. Der Spieler kann britisches Equipment testen, gemeinsame Logistikketten aufbauen und Rettungsübungen koordinieren.

Diplomatische Dilemmata: Entscheidungen treffen, wie weit die technische und taktische Zusammenarbeit gehen darf, ohne den strikten Neutralitätsstatus der Schweiz zu verletzen.

4. Vibe-Coding Roadmap (Erste Schritte)

1. Phase 1 – Basis-Szene & Alpen-Map: Erstellung eines kompakten Low-Poly-Alpentals mit Kaserne, Schiessstand (Zielscheiben), Helikopter-Landeplatz und einem bewachten Grenzpass.

2. Phase 2 – Rollenwechsel-Mechanik: Implementierung der Kamera- und Steuerungsübergabe zwischen Infanterist, Geländefahrzeug/Panzer und Helikopter/Jet.

3. Phase 3 – Trainings- & Grenz-Events: Einführung von KI-Rekruten für Übungsparcours sowie zufälligen Grenz-Ereignissen (z. B. Luftraumverletzungen durch unbekannte Flugzeuge, die eskortiert werden müssen).

4. Phase 4 – Schweizer Lokalkolorit: Integration von Soundeffekten, Funk-Funksprüchen, Schweizer Fahrzeug-Tarnmustern und Moralsystemen (z. B. Verpflegung im Feld).
