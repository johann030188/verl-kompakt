# Quellenregister von Verl kompakt

Die [Verler Weihnachtsschließzeit (09.12.2026)](https://www.verl.de/aktuelles/rathaus-vom-24-dezember-bis-zum-3-januar-geschlossen.html) ergänzt die regulären Zeiten von Rathaus, Bürgerservice und Standesamt. Das Sonderfenster für Bestattungsunternehmen wird nicht als allgemeine Öffnungszeit angezeigt.

Stand: 17.12.2026. Dieses Register listet alle Quellen, die automatisch abgerufen werden. Zu jeder Quelle steht, was übernommen wird, wie oft und durch welches Skript. Die Grundregeln stehen in `README.md` im Abschnitt „Regeln für die öffentliche Inhaltsfassung“ und in `public-data-policy.mjs`.

Für alle Quellen gilt:

- **Fakten mit Link statt fremder Texte.** Übernommen werden Titel, Datum, Uhrzeit, Ort, Öffnungszeiten, Preise und Abfahrtszeiten, jeweils mit Link zur Originalseite. Fremde Fließtexte, Fotos, Logos und Grafiken werden nicht übernommen.
- **Ehrlicher Stand.** Jede Quelle hat einen Prüfzeitpunkt. Schlägt ein Abruf fehl, bleibt der letzte bestätigte Stand erhalten und wird als älter gekennzeichnet. Nichts wird erfunden oder simuliert.
- **Wenige Anfragen.** Der Abruf läuft stündlich auf GitHub (`.github/workflows/pages.yml`, angestoßen vom Stundentakt `stundentakt.yml`), die Linkprüfung höchstens einmal täglich. Die gemeinsame Abruffunktion in `sources.mjs` kennzeichnet ihre Anfragen als `VerlKompakt/1.0`.
- **Nutzungsbedingungen.** Wo ein Anbieter Bedingungen veröffentlicht, sind sie unten genannt. Steht dort „nicht gesondert geprüft“, beschränkt sich die Nutzung auf Fakten mit Link. Bei Einwänden eines Anbieters wird die Quelle entfernt.

| Bereich | Quelle | Übernommen | Rhythmus | Skript |
|---|---|---|---|---|
| Nachrichten | Stadt Verl, Aktuelles (`www.verl.de/aktuelles.html`) | Titel, Veröffentlichungsdatum, Link | stündlich | `refresh-news.mjs` / `news-source.mjs` |
| Nachrichten | Bibliothek Verl, Meldungen (`www.bibliothek.verl.de`) | Titel, Datum, Link | stündlich | `refresh-news.mjs` |
| Nachrichten | TV Verl, RSS-Feed (`tv-verl.de/feed/`) | Titel, Datum, Link | stündlich | `refresh-news.mjs` |
| Nachrichten | Die Glocke, RSS-Feed des Lokalteils Verl (`www.die-glocke.de/rss/verl`) | Titel, Datum, Link; kein Anrisstext. Nicht übernommen werden Überschriften mit Unfällen, Straftaten oder Polizeieinsätzen und Überschriften, die eine Person nennen (Vorname oder z. B. „Zahnarzt Name“) | stündlich | `refresh-news.mjs` / `news-source.mjs` |
| Nachrichten | Radio Gütersloh, Nachrichten Kreis Gütersloh (`www.radioguetersloh.de`) | nur Überschriften, die Verl oder einen Ortsteil nennen: Titel, Datum, Link; dieselben Filter wie bei der Glocke | stündlich | `refresh-news.mjs` |
| Nachrichten | SC Verl, Startseite (`www.sportclub-verl.de`) | Artikel, Spielberichte und Vorberichte mit Datum: Titel, Datum, Link; ohne „Matchfacts“ | stündlich | `refresh-news.mjs` |
| Nachrichten (redaktionell) | u. a. Stadt Verl, SC Verl, Radio Gütersloh, Kreis Gütersloh, lokale Presse (eigene Kurzinfos zu einzelnen Meldungen) | eigene Kurzhinweise mit Link, keine Volltexte | bei redaktioneller Pflege | `articles.json` |
| Polizei | Presseportal, Polizei Gütersloh (`www.presseportal.de`) | nur Meldungen mit Verl-Bezug als neutraler, befristeter Link, keine Personen- oder Tatdetails | stündlich | `police-source.mjs` |
| Termine | Veranstaltungskalender der Stadt Verl (einschließlich Ostwestfalenhalle) | Titel, Datum, Uhrzeit, Ort, Link | stündlich | `refresh-data.mjs` / `sources.mjs` |
| Termine | FLY Verl (`www.fly-verl.de`) | Donnerstagsprogramm und Ausflüge: Titel, Datum, Link | stündlich | `fly-source.mjs` |
| Termine | Veranstalterseiten (Flohmarkt mit Flair, marktcom, Juke-In 50s Club) | Termine mit Verl-Bezug, Link | stündlich | `venue-events-source.mjs` |
| Familie & Kurse | Droste-Haus (`www.droste-haus.de`) | Kurstitel, Alter, Termine, Anmeldestatus, Link | stündlich | `family-sources.mjs` |
| Familie & Kurse | TV Verl, Kursbuchung über yolawo (`tv-verl.de`, `api.yolawo.de`) | Kinderkurse: Titel, Alter, Zeiten, Link | stündlich | `tv-kids-source.mjs` |
| Ferien | Schulministerium NRW (`www.schulministerium.nrw`) | Ferientermine | stündlich | `family-sources.mjs` |
| Bäder | Hallenbad/Freibad der Stadt Verl, Bäderportal (`baeder.verl.de`) | Badezeiten, Kurse, Link | stündlich | `sources.mjs` |
| SC Verl | DFB-Datencenter (`datencenter.dfb.de`), SC Verl (`www.sportclub-verl.de`) | Tabelle, Spielplan, Ticket-Link | stündlich | `sources.mjs` |
| Abfall | Straßenverzeichnis „Abfuhrbezirke“ (https://www.verl.de/service/abfallentsorgung/umwelt-und-abfallkalender/abfuhrbezirke.html) und digitaler Abfallkalender (https://www.verl.de/service/abfallentsorgung/umwelt-und-abfallkalender.html) der Stadt Verl | Straße, Hausnummernbereich und Abfuhrbezirk; Termine je Bezirk und Tonne (laufendes Jahr, Folgejahr sobald veröffentlicht). **Veröffentlichung abgeschaltet**, bis die Stadt Verl der Übernahme zustimmt (Impressum der Stadt: Vervielfältigung von Daten nur mit vorheriger Zustimmung). Schalter `WASTE_DIRECTORY_PUBLIC` in `public-data-policy.mjs`; danach höchstens alle 12 Stunden. | ausgeschaltet | `refresh-waste.mjs`, `sources.mjs` |
| Öffnungszeiten | Betreiberseiten (u. a. ALDI Nord, EDEKA, Lidl, sb Lüning, Rossmann, Apotheken, Bäckereien, Bibliothek, Pro Arbeit, Coworking Verl, Starp, Wittkemper) | reguläre und abweichende Öffnungszeiten, Link | stündlich | `refresh-opening-hours.mjs` / `opening-hours-source.mjs` |
| Orte-Verzeichnis | einzeln geprüfte Betreiber- und Stadtseiten (`development/directory-extras.json`, `restaurants.json`) | Adresse, Öffnungszeiten, Kontakt laut Quelle; nur Einzeleinträge, kein Komplettverzeichnis | redaktionell; Erreichbarkeit täglich | `refresh-directory-links.mjs` |
| Bus | VRR-Haltestellenmonitor (`haltestellenmonitor.vrr.de`) | Abfahrten an vier Verler Haltestellen | stündlich | `refresh-departures.mjs` / `departures-source.mjs` |
| Verkehr | go.on Gütersloh (`www.go-on-gbs.de`) | Linienmeldungen (Linie 73) und S18-Fahrplan, Link | stündlich | `mobility-source.mjs` |
| Baustellen | Baustellenübersicht der Stadt Verl | Straße, Beginn, von der Stadt genanntes geplantes Ende, Link; eigene Kurztexte statt des städtischen Textes | stündlich | `mobility-source.mjs` (`parseCityWorks`) |
| Stadtthemen in der Suche | Startseite und Serviceportal der Stadt Verl (`www.verl.de`) | Titel und Link einer ausgewählten Liste von Alltagsthemen (zurzeit rund 135, höchstens 140), nicht der vollständige Dienstleistungskatalog; die Auswahl steht in `public-data-policy.mjs` | stündlich | `sources.mjs` / `refresh-data.mjs` |
| Personalausweis-Checkliste | Dienstleistung „Personalausweis“ im Serviceportal der Stadt Verl (Seite `www.verl.de/serviceportal?…eintrag=61`, Abgleich über die öffentliche Portal-Schnittstelle `verl.optigov.app/api`) | Kurzfassung von Unterlagen, Kosten, Bearbeitungsdauer am 21.12.2026 von Hand übernommen; der Abgleich liest nur diese Sachfelder und ob eine Online-Terminbuchung hinterlegt ist, keine Mitarbeiterdaten. Bei Änderungen zeigt die App einen Hinweis auf die Stadtseite | stündlich | `id-card-source.mjs`, `development/IdCardGuide.tsx` |
| Reisepass-Checkliste | [Reisepass](https://www.verl.de/serviceportal?ansicht=dienstleistung&eintrag=44), [Kinderreisepass](https://www.verl.de/serviceportal?ansicht=dienstleistung&eintrag=17), [Paßgesetz § 6](https://www.gesetze-im-internet.de/pa_g_1986/__6.html), [Auswärtiges Amt](https://www.auswaertiges-amt.de/de/service/konsularinfo/reisepaesse-und-personalausweise) | Eigene Kurzfassung zu Unterlagen, Gebühren, Dauer und früherem Kinderreisepass; Originalseiten verlinkt, kein automatischer Abruf und keine Mitarbeiterdaten | redaktionell geprüft am 21.12.2026 | `passport-source.mjs`, `development/PassportGuide.tsx` |
| Notdienste & Hilfe | Notfallnummern der Stadt Verl, 116117, Apothekerkammer, Zahnärzte Westfalen-Lippe, Notaufnahme-Seiten von Klinikum Gütersloh und Sankt Elisabeth Hospital Gütersloh | Nummer, Adresse und kurzer eigener Hinweis mit Link; Links täglich auf Erreichbarkeit geprüft | Inhalt bei redaktioneller Pflege, Linkprüfung täglich | `family-guide.json` / `refresh-directory-links.mjs` |
| Verl von A bis Z | Seiten der Stadt Verl (Kitas, Schulen, OGS, VHS, Vereine, Ehrenamt, Pflege, Senioren, Altglas, Hunde, flex taxi, Ladesäulen, Neubürger, Sterbefall), VHS Verl–Harsewinkel–Schloß Holte-Stukenbrock, Musik- und Kulturverband Verl, Pastoraler Raum am Ölbach, Evangelische Kirchengemeinde Verl | eigene Kurztexte, wenige Eckdaten (z. B. Buchungsnummer flex taxi, VHS-Geschäftsstelle), Links; keine kopierten Verzeichnisse oder Personennamen | Inhalt bei redaktioneller Pflege, Linkprüfung täglich | `verl-abc.json` / `refresh-directory-links.mjs` |
| Restaurantzeiten | Websites der eingetragenen Restaurants (`restaurants.json`) | nur der Fingerabdruck des Zeiten-Abschnitts (Wochentage, Uhrzeiten, Ruhetage); Wochenpläne selbst werden nur von Hand nach Prüfung eingetragen. Unverändert bestätigt den Prüfstand, eine Änderung kennzeichnet den Eintrag sofort als „bitte prüfen“. | je Seite höchstens alle 12 Stunden | `refresh-restaurants.mjs` / `restaurant-check-source.mjs` |
| Wetter | Open-Meteo (`api.open-meteo.com`) | Vorhersage für Verl; Lizenz CC BY 4.0, Quelle in der App genannt | stündlich | `refresh-weather.mjs` |
| Wetterwarnungen | Deutscher Wetterdienst, GeoServer (`maps.dwd.de`, Ebene `dwd:Warnungen_Gemeinden`, Warnzelle 805754044 „Stadt Verl“) | Amtliche Warnungen: Stufe, Überschrift, Text, Handlungsempfehlung, Gültigkeit; Open Data, Quelle „Deutscher Wetterdienst“ in der App genannt, Link auf die Warnseite für Verl. Bei Abruffehlern oder einem Stand älter als 3 Stunden zeigt die App „Warnstatus nicht bestätigt“ statt „keine Warnung“. | stündlich | `refresh-weather.mjs`, `dwd-warnings.mjs` |
| Übersetzung | Argos-Translate-Modelle, lokal auf GitHub ausgeführt | maschinelle Übersetzung neuer Inhalte (Russisch, Englisch); keine Übermittlung an Übersetzungsdienste | stündlich, nur bei neuen Texten | `translate-languages.py` |

Nicht aufgenommen:

- **SC-Verl-Nachrichten.** Die Seiten nennen kein Veröffentlichungsdatum.
- **Anzeigen-, Karten- und Bewertungsplattformen.** Ihre Verzeichnisse werden nicht kopiert.
- **Die städtische Website-Suche.** Sie wird nur verlinkt; Suchbegriffe werden erst beim Öffnen dieses Links übertragen.
