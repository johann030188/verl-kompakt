# Verl kompakt – Anforderungen und Status

Stand: 17.12.2026. Grundlage: Master-Prompt des Betreibers vom 16.12.2026 (Abschnitte 1–24). Bei Konflikten gilt die jüngere konkrete Vorgabe.
Diese Datei ist die gepflegte Status-Checkliste. Private Angaben des Betreibers und seiner Familie gehören nicht hierher.

Legende: ✅ vorhanden · 🔧 vorhanden, zu verbessern · 🆕 neu umzusetzen · 🔑 braucht Zugang, Quelle oder Freigabe des Betreibers

## Betrieb (zuerst)

| Punkt | Status | Befund / nächster Schritt |
|---|---|---|
| Stündlicher serverseitiger Abruf (Abschnitt 21) | 🔧 / 🔑 | Workflow `.github/workflows/pages.yml` läuft ab diesem Branch stündlich (`20 * * * *`). **Der Workflow ist auf GitHub seit dem 04.12.2026 manuell deaktiviert** (`disabled_manually`). Der letzte Lauf am 04.12. war erfolgreich. Wieder aktivieren erst **nach** dem Merge nach `main`, sonst wird kurz der alte Stand veröffentlicht. |
| GitHub Pages `johann030188.github.io/verl-kompakt/` | 🔑 | Liefert derzeit 404. Einstellung unter Settings → Pages → Source: „GitHub Actions“ prüfen. |
| Abruf-Skripte | ✅ | Am 16.12.2026 lokal geprüft: alle 15 Quellen in `refresh-data.mjs` „ok“, Busabfahrten „ok“, echter Open-Meteo-Wert. Fehler einzelner Quellen blockieren die übrigen nicht. |
| Nachladen in der offenen App | ✅ | News, Termine und Busabfahrten laden stündlich nach (vorher drei Stunden). |
| ChatGPT-Site (`*.chatgpt.site`) | ℹ️ | Technisch getrennt und nicht an den stündlichen GitHub-Abruf angeschlossen. Ihr Datenstand ist vom 08.–14.12. |

## Checkliste nach Abschnitten

| # | Bereich | Status | Befund |
|---|---|---|---|
| 2 | Repository, Branch-Arbeit, Rückrollbarkeit | ✅ | Arbeit in Branches mit Pull Request; `main` nur nach Freigabe. |
| 3 | Name, Herzensprojekt-/Unabhängigkeitshinweis | ✅ | Seit dem ChatGPT-Stand vom 14.12. auf der Startseite. Noch in allen künftigen Sprachen nötig. |
| 3 | Hauptnavigation Start · News · Termine · Familie · Service · Mehr | ✅ | Seit 14.12. vorhanden; alte `?bereich=`-Links bleiben gültig. |
| 3 | Schriftgröße, Nach-oben-Knopf | ✅ | Vorhanden. Den Zurück-Pfeil mit Browser-History in allen Unteransichten noch E2E-testen. |
| 3 | Mobile Kacheln | ✅ | Am 17.12. behoben: Auf dem Handy brachen Wörter mitten im Wort um. Jetzt zwei Spalten mit Symbol neben dem Text. |
| 4 | Startseite (Uhr, Wetter, Suche, Heute, Tipps, Neu seit Besuch) | ✅ | Wetter wird nach 4 h ohne frischen Wert als „nicht aktuell“ gekennzeichnet. |
| 5 | News, Polizei nur mit Verl-Ortsbezug, Archiv | 🔧 | Vorhanden. Die öffentliche Inhaltsregel kürzt derzeit auch harmlose Meldungen (z. B. SC Verl) auf einen Quellenhinweis; besser eigene Kurzfassungen. Datumsfilter und Zusammenführen von Mehrfachberichten fehlen noch. Die redaktionellen Zusammenfassungen entstehen nicht im stündlichen Workflow. |
| 6 | Termine, FLY, Monatskalender, Filter, „Lohnt sich“ | 🔧 | Umfangreich vorhanden. Filter drinnen/draußen und kostenlos ergänzen, soweit Daten vorliegen. |
| 7 | Familie & Kurse, Droste-Haus, TV Verl, Altersvoreinstellungen 7/10 | ✅ / 🔧 | Vorhanden. Programmjahr 2027 erst bei offizieller Veröffentlichung übernehmen. |
| 8 | Hallenbad/Freibad, Kartenregeln | ✅ | Kartenregeln regelmäßig gegen baeder.verl.de prüfen. |
| 9 | SC Verl | ✅ | Daten aus dem DFB-Datencenter. |
| 10–11 | Branchenverzeichnis, Essen & Trinken | 🔧 | Deutlich ausgebaut (`directory-extras.json`, `directory-contacts.json`), aber nicht vollständig. Jeden Eintrag einzeln an der Originalquelle prüfen. |
| 12 | Abfallkalender, Wertstoffhof, Gartenabfall Marienstraße, Laubbehälter | ✅ | Suchtests für Kompost/Grünschnitt/Rasenschnitt/Marienstraße bestehen. Folgejahr 2027 bei Veröffentlichung prüfen. |
| 13 | ICS-Export, Erinnerungen, Favoriten | ✅ | Ganztägige Abfalltermine, `VALARM`, lokale Merkliste. |
| 14 | Bus & Verkehr | 🔧 | 4 Haltestellen über den VRR-Monitor; Baustellen und Sperrungen ausbaufähig. |
| 15 | Notdienste | ✅ | Verweis auf die offizielle Notdienstsuche; Stand regelmäßig prüfen. |
| 16 | Börse Verl | ✅ | Vorkonfigurierte Suchlinks, lokale Profile, keine Scraper. |
| 17 | Verl früher | ✅ | Nur lizenzgeprüfte Bilder (`bilder/README.md`). |
| 18 | Fehlertolerante globale Suche | ✅ | Alle Pflichtbegriffe am 17.12. im Browser geprüft (siehe Testbericht im PR). |
| 19 | Sprachen | 🔧 / 🆕 | Deutsch und Russisch vorhanden. Englisch, Türkisch, Arabisch (RTL) und Aramäisch (Turoyo/Surayt) fehlen. Aramäisch nur als gekennzeichnete Vorschau, bis Muttersprachler es prüfen. |
| 20 | Feedback an den Betreiber | 🔑 | Bewusst deaktiviert, bis Impressum (§ 18 MStV), Datenschutzhinweise (Art. 13 DSGVO) und der Zielkanal freigegeben sind. Vorschlag: privates GitHub-Issue über einen kostenlosen, rate-limitierten Worker. |
| 21 | Quellenregister | 🔧 | Status pro Quelle in `live.json`; ein zentrales Register mit Nutzungsbedingungen fehlt noch. |
| 22 | Performance | 🔧 | JS-Bundle 1,44 MB (ca. 378 kB gzip) in einer Datei; Code-Splitting nach Rubrik und Sprache geplant. |
| 22 | Impressum/Datenschutz | 🔑 | Offen; Entscheidung des Betreibers. Keine privaten Kontaktdaten ungefragt veröffentlichen. |
| 23 | Abnahmetests | 🔧 | 49 Unit-Tests. Ein Browser-Vergleich (Chromium, iPhone-13-Emulation) wurde am 17.12. manuell ausgeführt; automatisierte Playwright-E2E-Tests (WebKit, Android, iPad, große Schrift) folgen. Echte iPhone-Geräte wurden nicht getestet. |

## Etappen

1. **Dieser PR:** stündlicher Abruf, Nachladen in der App, mobile Kacheln, keine Familiennamen im öffentlichen Code.
2. Workflow und Pages nach dem Merge wieder aktivieren, einen echten Lauf nachweisen.
3. Playwright-E2E-Tests (Pflicht-Suchbegriffe, Navigation, große Schrift, WebKit) und Code-Splitting.
4. Englisch und Türkisch (lokale Argos-Modelle, kostenlos), Arabisch mit RTL, Aramäisch als Vorschau.
5. Ausbau des Branchenverzeichnisses und der News-Kurzfassungen.
6. Feedback-Kanal nach Freigabe von Impressum und Datenschutz.
