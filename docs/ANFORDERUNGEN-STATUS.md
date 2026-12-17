# Verl kompakt – Anforderungen und Status

Stand: 17.12.2026. Grundlage: Master-Prompt des Betreibers vom 16.12.2026 (Abschnitte 1–24). Bei Konflikten gilt die jüngere konkrete Vorgabe.
Diese Datei ist die gepflegte Status-Checkliste. Private Angaben des Betreibers und seiner Familie gehören nicht hierher.

Legende: ✅ vorhanden · 🔧 vorhanden, zu verbessern · 🆕 neu umzusetzen · 🔑 braucht Zugang, Quelle oder Freigabe des Betreibers

## Betrieb (zuerst)

| Punkt | Status | Befund / nächster Schritt |
|---|---|---|
| Stündlicher serverseitiger Abruf (Abschnitt 21) | ✅ / 🔧 | Workflow `.github/workflows/pages.yml` (Zeitplan `20 * * * *`). Vom 04.12. bis 17.12. startete GitHub den Zeitplan nicht; der Abruf lief in dieser Zeit nur manuell oder nach Änderungen. Am 17.12. um 17:13 UTC kam der erste zeitgesteuerte Lauf seit dem 04.12. (erfolgreich). Ob die Läufe stündlich weiterkommen, wird beobachtet. Als Rückfallebene stößt `zeitgeber.yml` (PR #5) den Abruf an, wenn 40 Minuten lang kein Lauf begonnen hat. Die App zeigt immer den Zeitpunkt des letzten erfolgreichen Abrufs. |
| GitHub Pages `johann030188.github.io/verl-kompakt/` | ✅ | Seit dem 17.12. wieder erreichbar. Zweimal meldete GitHub das hochgeladene Seitenpaket direkt danach als „nicht gefunden“; seit dem 17.12. läuft das Veröffentlichen deshalb als eigener Schritt mit automatischem zweitem Versuch. |
| Abruf-Skripte | ✅ | Am 16.12.2026 lokal geprüft: alle 15 Quellen in `refresh-data.mjs` „ok“, Busabfahrten „ok“, echter Open-Meteo-Wert. Fehler einzelner Quellen blockieren die übrigen nicht. |
| Nachladen in der offenen App | ✅ | News, Termine und Busabfahrten laden stündlich nach (vorher drei Stunden). |
| ChatGPT-Site (`*.chatgpt.site`) | ℹ️ | Technisch getrennt und nicht an den stündlichen GitHub-Abruf angeschlossen. Ihr Datenstand ist vom 08.–14.12. |

## Checkliste nach Abschnitten

| # | Bereich | Status | Befund |
|---|---|---|---|
| 2 | Repository, Branch-Arbeit, Rückrollbarkeit | ✅ | Arbeit in Branches mit Pull Request; `main` nur nach Freigabe. |
| 3 | Name, Herzensprojekt-/Unabhängigkeitshinweis | ✅ | Seit dem ChatGPT-Stand vom 14.12. auf der Startseite, seit Etappe 4 in allen fünf Sprachen (Browsertest prüft EN/TR/AR). |
| 3 | Hauptnavigation Start · News · Termine · Familie · Service · Mehr | ✅ | Seit 14.12. vorhanden; alte `?bereich=`-Links bleiben gültig. |
| 3 | Schriftgröße, Nach-oben-Knopf, Zurück | ✅ | Browsertests prüfen große Schrift (bleibt gespeichert, kein Überlauf), Nach-oben-Knopf und die Zurück-Funktion des Browsers. |
| 3 | Mobile Kacheln | ✅ | Am 17.12. behoben: Auf dem Handy brachen Wörter mitten im Wort um. Jetzt zwei Spalten mit Symbol neben dem Text. |
| 4 | Startseite (Uhr, Wetter, Suche, Heute, Tipps, Neu seit Besuch) | ✅ | Wetter wird nach 4 h ohne frischen Wert als „nicht aktuell“ gekennzeichnet. |
| 5 | News, Polizei nur mit Verl-Ortsbezug, Archiv | ✅ / 🔧 | Seit Etappe 5 übernimmt der stündliche Ablauf neue Meldungen von Stadt Verl, Bibliothek Verl und TV Verl automatisch: Titel, Datum und Link (`refresh-news.mjs`). Bestehende Beiträge werden nie entfernt. Unfälle, Polizei- und andere sensible Themen werden nicht automatisch übernommen. Meldet eine zweite Quelle dasselbe Thema innerhalb von drei Tagen, wird es nicht doppelt aufgenommen. Bereits gespeicherte Doppelungen werden nicht nachträglich zusammengelegt. Zeitraumfilter „Letzte 7 / 30 Tage“. Offen: Eigene Kurzfassungen statt reiner Quellenhinweise brauchen weiterhin redaktionelle Pflege. |
| 6 | Termine, FLY, Monatskalender, Filter, „Lohnt sich“ | ✅ | Umfangreich vorhanden, einschließlich der Filter „drinnen/draußen“ und „kostenlos“. Sie greifen nur, wo Ort bzw. Preis belegt sind. |
| 7 | Familie & Kurse, Droste-Haus, TV Verl, Altersauswahl | ✅ / 🔧 | Vorhanden. Seit Etappe 6c ohne feste Vorgabe: ohne Auswahl alle Angebote, optional bis zu vier Altersangaben (0–17 Jahre), nur im Browser gespeichert; eine früher gespeicherte Auswahl wird übernommen. Programmjahr 2027 erst bei offizieller Veröffentlichung übernehmen. |
| 8 | Hallenbad/Freibad, Kartenregeln | ✅ | Kartenregeln regelmäßig gegen baeder.verl.de prüfen. |
| 9 | SC Verl | ✅ | Daten aus dem DFB-Datencenter. |
| 10–11 | Branchenverzeichnis, Essen & Trinken | 🔧 | Deutlich ausgebaut (`directory-extras.json`, `directory-contacts.json`), aber nicht vollständig. Seit Etappe 5 finden Alltagswörter je Branche die vorhandenen Einträge (z. B. Supermarkt, Bäcker, Arzt, Tankstelle). Ohne Treffer verweist die Suche auf das Branchenverzeichnis der Stadt. Die Quellenseiten werden täglich auf Erreichbarkeit geprüft (`refresh-directory-links.mjs`): Ist eine Seite seit drei Tagen gelöscht oder gestört, erhält der Eintrag einen Hinweis. Neue Einträge nur einzeln aus Originalquellen. |
| 12 | Abfallkalender, Wertstoffhof, Gartenabfall Marienstraße, Laubbehälter | ✅ | Suchtests für Kompost/Grünschnitt/Rasenschnitt/Marienstraße bestehen. Folgejahr 2027 bei Veröffentlichung prüfen. |
| 13 | ICS-Export, Erinnerungen, Favoriten | ✅ | Ganztägige Abfalltermine, `VALARM`, lokale Merkliste. Der Browsertest lädt eine echte .ics-Datei mit Erinnerung herunter und prüft sie. |
| 14 | Bus & Verkehr | ✅ | Abfahrten an 4 Haltestellen über den VRR-Monitor. Seit Etappe 5b übernimmt der stündliche Ablauf alle Einträge der städtischen Baustellenübersicht: Straße, Beginn, das von der Stadt genannte geplante Ende und den Link, dazu eigene Kurztexte. Vorher war nur der Wachtelweg fest eingetragen. Dazu kommen die Linie-73-Meldung von go.on und der S18-Fahrplan. |
| 15 | Notdienste | ✅ | Verweis auf die offizielle Notdienstsuche. Seit Etappe 6a auch die beiden nächsten Notaufnahmen (Klinikum Gütersloh, Sankt Elisabeth Hospital Gütersloh), Giftnotruf, Krisendienst, Telefonseelsorge und ein Hinweis auf weitere städtische Notfallnummern. Alle Links laufen durch die tägliche Linkprüfung. |
| 16 | Börse Verl | ✅ | Vorkonfigurierte Suchlinks, lokale Profile, keine Scraper. |
| 17 | Verl früher | ✅ | Nur lizenzgeprüfte Bilder (`bilder/README.md`). |
| 18 | Fehlertolerante globale Suche | ✅ | Alle Pflichtbegriffe sind als automatischer Browsertest hinterlegt. „ewims“ öffnet die Karte von Evim’s und scrollt sie ins Bild; Bereichsnamen (Hallenbad, Freibad, SC Verl, Abfallkalender) stehen vor Einzeltreffern; „Suche zurücksetzen“ leert das Feld. Treffer am Wortanfang stehen vor Treffern mitten im Wort („Laub“ vor „Urlaub“). „FLY“ führt seit dem 17.12. immer zum FLY-Bereich, auch wenn das Programm in Ferien keine Termine nennt. Seit Etappe 6a zeigt die Hauptsuche unter den App-Treffern bis zu drei passende Stadtthemen (z. B. „Taxi“, „Hausarzt“, „VHS“, „Altglas“, „Hundesteuer“). Die Auswahl umfasst rund 135 Alltagsthemen statt bisher 26. |
| 19 | Sprachen | ✅ / 🔧 | Deutsch und Russisch vollständig. Seit Etappe 4 auch **Englisch**, **Türkisch (Vorschau)** und **Arabisch (Vorschau, von rechts nach links)**. Die Sprachwahl bietet „Deutsch“ und „Русский“ als Knöpfe, die übrigen Sprachen unter „Mehr · More“. Menüs, Hinweise, Kalender, Suche und der Unabhängigkeitshinweis sind von Hand übersetzt (je 916 Texte in `ui-en/tr/ar.json`). Englische Inhalte (Nachrichten, Termine) übersetzt der stündliche Ablauf lokal und kostenlos (Argos), ungeprüft. Türkisch und Arabisch übersetzen nur die Oberfläche: Im Testlauf am 17.12. hat die Modellkette über Englisch Fakten verändert (z. B. Wochentag, Ortsname). Inhalte bleiben dort deshalb deutsch. Beide bleiben Vorschau, bis Muttersprachler sie geprüft haben. **Aramäisch (Turoyo/Surayt) ist bewusst nicht enthalten:** Es gibt keine verlässliche freie maschinelle Übersetzung, und eine selbst geschriebene Fassung wäre ohne muttersprachliche Prüfung nicht belastbar. Mit einer Person, die prüfen kann, lässt sich die Oberfläche (ca. 900 Texte) gezielt ergänzen. |
| 20 | Feedback an den Betreiber | 🔑 | Bewusst deaktiviert, bis Impressum (§ 18 MStV), Datenschutzhinweise (Art. 13 DSGVO) und der Zielkanal freigegeben sind. Vorschlag: privates GitHub-Issue über einen kostenlosen, rate-limitierten Worker. |
| 21 | Quellenregister | ✅ | `docs/QUELLEN.md` listet jede automatisch abgerufene Quelle: was übernommen wird, wie oft, durch welches Skript und, soweit veröffentlicht, mit welchen Nutzungsbedingungen. Den Status pro Quelle zeigen `live.json` und `digest.json`. |
| 22 | Performance | 🔧 | Am 17.12. das geprüfte Russisch-Paket abgetrennt: Haupt-Bundle von 1,46 MB (379 kB gzip) auf 0,84 MB (200 kB gzip). Das Russisch-Paket lädt sofort bei Russisch, sonst nach 1,5 s im Hintergrund und steht dann auch offline bereit. Weitere Aufteilung nach Rubrik möglich. |
| 22 | Impressum/Datenschutz | 🔑 | Offen; Entscheidung des Betreibers. Keine privaten Kontaktdaten ungefragt veröffentlichen. |
| 23 | Abnahmetests | ✅ / 🔧 | 87 Unit-Tests und 24 Browsertests (`development/e2e/app.e2e.mjs`): iPhone 13, iPhone SE, Android Pixel 7, iPad hoch/quer, Desktop 1024/1440, große Schrift, Pflicht-Suchbegriffe, Russisch, Englisch/Türkisch/Arabisch (Richtung, Navigation ohne Überlauf, Speichern der Sprache), News-Zeitraumfilter, ICS-Export, Offline-Start. Der Workflow `.github/workflows/tests.yml` führt sie bei jedem Pull Request aus, dort auch mit WebKit (Safari-Engine). Emulation ersetzt keinen Test auf einem echten iPhone. |

## Etappen

1. ✅ Stündlicher Abruf, Nachladen in der App, mobile Kacheln, keine Familiennamen im öffentlichen Code (PR #1).
2. ✅ Workflow und Pages wieder aktiv, Suchbegriffe für Gartenabfall gegen den stündlichen Abruf gesichert (PR #2). Nachweis eines zeitgesteuerten Laufs steht noch aus.
3. ✅ Browsertests (Pflicht-Suchbegriffe, Navigation, große Schrift, WebKit) und schnelleres Laden (PR #3, #4).
4. ✅ Englisch (mit maschineller Inhaltsübersetzung), Türkisch und Arabisch (Vorschau, nur Oberfläche, Arabisch von rechts nach links). Aramäisch zurückgestellt, bis eine muttersprachliche Prüfung möglich ist (PR #6).
5. ✅ Stündlicher Nachrichtenabruf aus offiziellen Quellen, News-Zeitraumfilter, Branchen-Suchwörter, tägliche Linkprüfung des Verzeichnisses, Quellenregister (PR #7). Erster Lauf am 17.12.: 3 neue Meldungen übernommen, 89 von 91 Quellenseiten erreichbar.
5b. ✅ Baustellen und Sperrungen automatisch aus der städtischen Baustellenübersicht (PR #8). Live seit 17.12.: Wachtelweg, Marienstraße, Haferkamp und Linie 73.
6a. ✅ Hauptsuche mit Stadtthemen, Notaufnahmen und weiteren Notfallnummern (PR #11). Live seit 17.12.: 135 Stadtthemen.
6b. ✅ „Verl von A bis Z“ unter „Mehr“: 17 Alltagsthemen (Kitas, Schulen, OGS, VHS, Vereine, Musik & Kultur, Ehrenamt, Kirchen, Ärzte, Senioren, Pflege, Altglas & Altkleider, Hundesteuer, flex taxi, Ladesäulen, Neu in Verl, Friedhöfe) mit eigenen Kurztexten und Links; Suchtreffer öffnen den Eintrag direkt (PR #12). Live seit 17.12.
6c. ✅ Familie ohne feste Vorauswahl „7 oder 10 Jahre“: alle Angebote ohne Auswahl, Alter optional und nur lokal gespeichert, Altersgruppen aus Alter, Klassenstufe oder Grundschulangabe (PR folgt).
6. Feedback-Kanal nach Freigabe von Impressum und Datenschutz.
