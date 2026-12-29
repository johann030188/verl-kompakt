# Quellenregister von Verl kompakt

- Erstnutzer-Korrekturen (22.12.2026): [Wochenmarkt-Meldung mit Schlusszeiten](https://www.verl.de/aktuelles/wochenmarkt-zweimal-dienstags-statt-freitags.html) und [Sperrmüllabholung einschließlich Anmeldung](https://www.verl.de/serviceportal?ansicht=dienstleistung&eintrag=72) am Original geprüft. Nur gezielte Links auf bereits vorhandene Stadtquellen; keine Übernahme von Abfuhr- oder Bezirksdaten und kein neuer Abruf.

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
| Neue Westfälische | [Lokalteil Verl](https://www.nw.de/lokal/kreis_guetersloh/verl) | Redaktionelle Links zum Verler See (18.11.2026) und zum Jahresrückblick (28.12.2026). Ein vom Verlag für diesen Zweck freigegebener Verl-Feed konnte nicht bestätigt werden. | redaktionell | `articles.json` |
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
| Orte-Verzeichnis (Ergänzung 21.12.) | einzelne Filialseiten von [EDEKA](https://www.edeka.de/maerkte/802161/), [trinkgut](https://www.trinkgut.de/markt/j.-niederschulte), [Schröder Team](https://www.schroeder-teams.de/kontakte/standorte/schroeder-team-verl), [2Rad Krax](https://2rad-krax-verl.de/), [Westerbarkei](https://www.awesterbarkei.de/leistungen/waschpark), [star](https://standorte.star.de/nordrhein-westfalen/verl/paderborner-str.-19/139), Bestattungsbetrieben, [DHL](https://www.dhl.de/de/privatkunden/dhl-standorte-finden.html?address=33415%3A702&locationType=packstationen), Sparkasse, Fotostudio sowie städtische Einzeleinträge für Paketshops und Imbisse; alle Direktbelege in den Karten | Geschäftsadresse, belegte Standort- bzw. Bereichszeiten, ansonsten nur Herkunft und Adresse; keine Paketservicezeiten aus Tankstellen- oder Ladenzeiten abgeleitet | redaktionell; Erreichbarkeit täglich | `development/directory-extras.json` |
| Apotheken in Verl | [Stadtüberblick](https://www.verl.de/wohnen-leben/gesundheit/apotheken-in-verl.html) (Abgleich), Einzelbelege: [Bären-Apotheke](https://www.baeren-apotheke-verl.de/), [Fürst-Wenzel-Apotheke](https://www.fuerst-wenzel-apotheke.de/kontakt/), [Markt-Apotheke](https://markt-apotheke-verl.de/kontakt/) | Nur bestätigte Geschäftsadressen, Original-Links und reguläre Öffnungszeiten; Bären- und Fürst-Wenzel-Karten auch ohne Öffnungsdaten, ohne ersatzweise Öffnungsanzeige. Fürst-Wenzel: beim Samstag gilt die Betreiberseite (geschlossen), nicht die abweichende Stadtangabe. Keine Sonderzeiten oder Notdienste aus Wochenplänen abgeleitet | redaktionell geprüft am 22.12.2026; bestehender Öffnungszeitenabruf unverändert | `development/directory-extras.json` / `opening-hours-source.mjs` |
| Bus | VRR-Haltestellenmonitor (`haltestellenmonitor.vrr.de`) | Abfahrten an vier Verler Haltestellen | stündlich | `refresh-departures.mjs` / `departures-source.mjs` |
| Verkehr | go.on Gütersloh (`www.go-on-gbs.de`) | Linienmeldungen (Linie 73) und S18-Fahrplan, Link | stündlich | `mobility-source.mjs` |
| Baustellen | Baustellenübersicht der Stadt Verl | Straße, Beginn, von der Stadt genanntes geplantes Ende, Link; eigene Kurztexte statt des städtischen Textes | stündlich | `mobility-source.mjs` (`parseCityWorks`) |
| Stadtthemen in der Suche | Startseite und Serviceportal der Stadt Verl (`www.verl.de`) | Titel und Link einer ausgewählten Liste von Alltagsthemen (zurzeit rund 135, höchstens 140), nicht der vollständige Dienstleistungskatalog; die Auswahl steht in `public-data-policy.mjs` | stündlich | `sources.mjs` / `refresh-data.mjs` |
| Personalausweis-Checkliste | Dienstleistung „Personalausweis“ im Serviceportal der Stadt Verl (Seite `www.verl.de/serviceportal?…eintrag=61`, Abgleich über die öffentliche Portal-Schnittstelle `verl.optigov.app/api`) | Kurzfassung von Unterlagen, Kosten, Bearbeitungsdauer am 21.12.2026 von Hand übernommen; der Abgleich liest nur diese Sachfelder und ob eine Online-Terminbuchung hinterlegt ist, keine Mitarbeiterdaten. Bei Änderungen zeigt die App einen Hinweis auf die Stadtseite | stündlich | `id-card-source.mjs`, `development/IdCardGuide.tsx` |
| Reisepass-Checkliste | [Reisepass](https://www.verl.de/serviceportal?ansicht=dienstleistung&eintrag=44), [Kinderreisepass](https://www.verl.de/serviceportal?ansicht=dienstleistung&eintrag=17), [Paßgesetz § 6](https://www.gesetze-im-internet.de/pa_g_1986/__6.html), [Auswärtiges Amt](https://www.auswaertiges-amt.de/de/service/konsularinfo/reisepaesse-und-personalausweise) | Eigene Kurzfassung zu Unterlagen, Gebühren, Dauer und früherem Kinderreisepass; Originalseiten verlinkt, kein automatischer Abruf und keine Mitarbeiterdaten | redaktionell geprüft am 21.12.2026 | `passport-source.mjs`, `development/PassportGuide.tsx` |
| Notdienste & Hilfe | Notfallnummern der Stadt Verl, 116117, Apothekerkammer, Zahnärzte Westfalen-Lippe, Notaufnahme-Seiten von Klinikum Gütersloh und Sankt Elisabeth Hospital Gütersloh | Nummer, Adresse und kurzer eigener Hinweis mit Link; Links täglich auf Erreichbarkeit geprüft | Inhalt bei redaktioneller Pflege, Linkprüfung täglich | `family-guide.json` / `refresh-directory-links.mjs` |
| Störungsnummern in Verl | [Stadtwerk Verl · Kontakt](https://sw-verl.de/kontakt/), [Stadt Verl · Notfallnummern](https://www.verl.de/service/hilfe-im-notfall/notfallnummern.html); [DVGW · Verhalten bei Gasgeruch](https://www.dvgw.de/themen/gas/verbraucherinformationen/was-tun-bei-gasgeruch) | Strom 0800 4112244, Gas 05246 50306-111 und Trinkwasser 0800 7999970, am 22.12.2026 abgeglichen. Keine separat belegbaren Ortsteilnummern oder Anschlusszuordnungen übernommen. | Redaktionell und bestehende tägliche Nummernprüfung | `family-guide.json` |
| Verl von A bis Z | Seiten der Stadt Verl (Kitas, Schulen, OGS, VHS, Vereine, Ehrenamt, Pflege, Senioren, Altglas, Hunde, flex taxi, Ladesäulen, Neubürger, Sterbefall), VHS Verl–Harsewinkel–Schloß Holte-Stukenbrock, Musik- und Kulturverband Verl, Pastoraler Raum am Ölbach, Evangelische Kirchengemeinde Verl | eigene Kurztexte, wenige Eckdaten (z. B. Buchungsnummer flex taxi, VHS-Geschäftsstelle), Links; keine kopierten Verzeichnisse oder Personennamen | Inhalt bei redaktioneller Pflege, Linkprüfung täglich | `verl-abc.json` / `refresh-directory-links.mjs` |
| Restaurantzeiten | Websites der eingetragenen Restaurants (`restaurants.json`) | nur der Fingerabdruck des Zeiten-Abschnitts (Wochentage, Uhrzeiten, Ruhetage); Wochenpläne selbst werden nur von Hand nach Prüfung eingetragen. Unverändert bestätigt den Prüfstand, eine Änderung kennzeichnet den Eintrag sofort als „bitte prüfen“. | je Seite höchstens alle 12 Stunden | `refresh-restaurants.mjs` / `restaurant-check-source.mjs` |
| Wetter | Open-Meteo (`api.open-meteo.com`) | Wetterlage, Ersatzwert der Temperatur und 7-Tage-Vorhersage; Lizenz CC BY 4.0, Quelle in der App genannt | stündlich | `refresh-weather.mjs`, `weather-forecast.mjs` |
| Gemessene Temperatur | Deutscher Wetterdienst über Bright Sky (`api.brightsky.dev`) | Messwert der nächsten Station bis 35 km; App nennt Station, Entfernung und Messzeit; Datenbasis: Deutscher Wetterdienst | stündlich | `refresh-weather.mjs`, `weather-measured.mjs` |
| Wetterwarnungen | Deutscher Wetterdienst, GeoServer (`maps.dwd.de`, Ebene `dwd:Warnungen_Gemeinden`, Warnzelle 805754044 „Stadt Verl“) | Amtliche Warnungen: Stufe, Überschrift, Text, Handlungsempfehlung, Gültigkeit; Open Data, Quelle „Deutscher Wetterdienst“ in der App genannt, Link auf die Warnseite für Verl. Bei Abruffehlern oder einem Stand älter als 3 Stunden zeigt die App „Warnstatus nicht bestätigt“ statt „keine Warnung“. | stündlich | `refresh-weather.mjs`, `dwd-warnings.mjs` |
| Übersetzung | Argos-Translate-Modelle, lokal auf GitHub ausgeführt | maschinelle Übersetzung neuer Inhalte (Russisch, Englisch); keine Übermittlung an Übersetzungsdienste | stündlich, nur bei neuen Texten | `translate-languages.py` |

Nicht aufgenommen:

- **SC-Verl-Nachrichten.** Die Seiten nennen kein Veröffentlichungsdatum.
- **Anzeigen-, Karten- und Bewertungsplattformen.** Ihre Verzeichnisse werden nicht kopiert.
- **Die städtische Website-Suche.** Sie wird nur verlinkt; Suchbegriffe werden erst beim Öffnen dieses Links übertragen.

**Restaurantprüfung 21.12.2026:** [Kampwirth-Startseite](https://kampwirth.de/) und [Speisekartenseite](https://kampwirth.de/speisenkarte/) widersprechen sich zum Dienstag; Schließzeit siehe Startseite. [Kochwerk-Startseite](https://kochwerk-verl.de/) bestätigt die regulären Zeiten; die [Weihnachtskiste](https://kochwerk-verl.de/weihnachtskiste/) ist ein separates Abholangebot.

Polizei: Der [Hinweis zum Weihnachtsmarktstand](https://www.presseportal.de/blaulicht/pm/23127/6414315) und der [Hinweis zum Firmeneinbruch](https://www.presseportal.de/blaulicht/pm/23127/6414336) belegen die Unterscheidung der neutralen Titel. Beide können über die lokale Suche als offizielle Original-Links gefunden werden; keine Straßen- oder Tatdetails werden übernommen.

**Quellenprüfung Tattoo und Eiscafés (22.12.2026):** Im [städtischen Branchenverzeichnis](https://www.verl.de/wirtschaft-arbeit/branchenverzeichnis.html) wurde kein aktueller Einzeleintrag zu den geprüften zusätzlichen Standorten gefunden. [Gelateria La Luna: Standort Verl](https://gelateria-laluna.de/filialen/verl/) und [SC Verl: Mitteilung zur Partnerschaft mit Eiscafé Venezia](https://www.sportclub-verl.de/artikel/93270/eiscafe-venezia-neu-im-partner-netzwerk) sind die bereits verwendeten Belege; die Karten wurden nicht verändert. Die aktuelle [Standortliste des Eisautomatenbetreibers](https://kaltessuess.de/standorte/) führt Kaunitz nicht. Es wurden keine neuen Daten oder Abrufe aufgenommen.

### Ausflugsziele rund um Verl (redaktionell geprüft am 22.12.2026)

- **Rietberg:** Gartenschaupark ([Parkteil Nord](https://www.gartenschaupark-rietberg.de/unser-park/parkteil-nord.html), [Eintritt](https://www.gartenschaupark-rietberg.de/besucherinfos/preise.html)).
- **Schloß Holte-Stukenbrock:** [Holter Wald](https://www.schlossholtestukenbrock.de/freizeit-tourismus/ausflugsziele?cHash=83268b6303575f6801a83710d7b8cacb&tx_neulandevent_pi1%5Baction%5D=detail&tx_neulandevent_pi1%5Bcontroller%5D=Event&tx_neulandevent_pi1%5Bevent%5D=384), [Wegehinweise der Stadt](https://www.schlossholtestukenbrock.de/news/detail/holter-waldweg); keine aktuelle Freigabe einzelner Wege oder Preise übernommen.
- **Gütersloh:** [Stadtpark und Botanischer Garten](https://www.guetersloh.de/de/leben-in-guetersloh/gruenes-guetersloh/stadtpark.php), [freier Eintritt laut Stadt](https://www.guetersloh.de/de/rathaus/presseportal/news/meldungen/archiv/2020/botanischer-garten-green-flag-award.php), [Miele-Museum](https://www.guetersloh.de/de/kultur/kunst-in-guetersloh/denkmaeler-museen/das-miele-museum.php); Eintritt beim Museum nicht bestätigt.
- **Rheda-Wiedenbrück:** [Flora-Westfalica-Park](https://www.rheda-wiedenbrueck.de/kunst-kultur/flora-westfalica/flora-westfalica-park/), [Museum Wiedenbrücker Schule](https://wiedenbruecker-schule.de/museum/) und [Eintritt](https://wiedenbruecker-schule.de/oeffnungszeiten-eintritt/).
- **Bielefeld:** [Heimat-Tierpark Olderdissen](https://www.bielefeld.de/tierpark) und [Parkhinweise](https://www.bielefeld.de/tierpark/anfahrt).
- **Paderborn:** Heinz Nixdorf MuseumsForum ([Besuch und Eintritt](https://www.hnf.de/besuch/allgemeine-informationen/oeffnungszeiten-preise-anreise.html), [Dauerausstellung](https://www.hnf.de/dauerausstellung/ausstellungsbereiche/global-digital.html)).

Die Karten in `family-guide.json` enthalten eigene Kurztexte und einfache Links. Keine Preise in Euro, Fahrzeiten, Altersgrenzen, Fotos oder aktuellen Öffnungszusagen übernommen; Parkgebühren sind vom Eintritt getrennt. Keine neuen Abrufe oder Dienste.

- Öffnungszeiten zum Jahreswechsel: https://www.verl.de/aktuelles/oeffnungszeiten-von-wertstoffhof-und-gartenabfallannahme.html (Wertstoffhof, Gartenabfallannahme; befristet bis 06.01.2027)
  - Aktualisierte Originalmeldung vom 22.12.2026 geprüft: Wertstoffhof am 02.01.2027 von 8–13 Uhr ohne Sonderabfälle; am 06.01. von 14–18 Uhr ausschließlich Papier und Verpackungen, keine anderen Abfälle. Datierte Einschränkungen werden zusammen mit den Zeiten verarbeitet. Schließtage des Wertstoffhofs und der Gartenabfallannahme bleiben bestätigt. Kein Abfuhrkalender und keine Straßen-/Bezirksdaten übernommen.

- Déjà-Vu Club: Überschrift in [Die Glocke vom 23.12.2026](https://www.die-glocke.de/kreis-guetersloh/verl/artikel/deja-vu-club-in-verl-schliesst-nach-18-jahren-zum-jahresende-1798029915) meldet die Schließung zum Jahresende 2026. Eintrag trägt den Hinweis und endet am 31.12.2026; kein Artikeltext übernommen.

### Finden & Teilen (geprüft am 22.12.2026, redaktionell, kein automatischer Abruf)

- [Bibliothek der Dinge](https://www.bibliothek.verl.de/de/unsere-angebote/bibliothek-der-dinge.php): Ausleihe mit gültigem Bibliotheksausweis; Adresse Hauptstraße 15 von der [Website der Bibliothek](https://www.bibliothek.verl.de/).
- [Seniorenwegweiser der Stadt Verl, Juli bis Dezember 2026, Seite 22](https://www.verl.de/fileadmin/user_upload/Bilder_und_Dateien/02_Wohnen_und_Leben/07_Aelter_werden_in_Verl/Seniorenwegweiser_Juli_bis_Dezember_barrierearm.pdf): vier Standorte offener Bücherschränke. Die Ausgabe läuft zum Jahresende aus; im Januar 2027 gegen die neue Ausgabe prüfen.
- [Stadtmeldung zum Bücherschrank am Bühlbusch](https://www.verl.de/aktuelles/lesestoff-fuer-alle-neuer-offener-buecherschrank-im-stadtgebiet.html).

### Familie → Spielplätze (geprüft am 22.12.2026, redaktionell, kein automatischer Abruf)

- Detailseiten der [Stadt Verl → Spielplätze](https://www.verl.de/wohnen-leben/angebote-fuer-kinder/spielplaetze.html): Name, Straße, Ortsteil, Ausstattung, Zugang und Kartenmarke für 37 Plätze. Die Übersichtsseite selbst zeigte am 22.12.2026 nur eine Fehlermeldung.
- [Spielplatzbedarfsbericht 2026](https://www.verl.de/fileadmin/user_upload/Bilder_und_Dateien/05_Politik_und_Verwaltung/02_Verwaltung/Veroeffentlichungen/Spielplatzbedarfsbericht_2026.pdf): Anzahl (39 Kinderspielplätze und 1 Spielpunkt), Öffnungszeit 7–20 Uhr (S. 6), sowie Lessingstraße (S. 18), Spielpunkt Marktplatz (S. 22–23) und Bürmsche Wiese (S. 48–49), für die keine Detailseite gefunden wurde.
- Übernommen sind nur einzelne Fakten in eigenen Worten; keine Fotos, Karten oder Beschreibungstexte. Eine ausdrückliche Zusage der Stadt zur Wiederverwendung liegt nicht vor.
- „Route in Google Maps“ ist ein einfacher Link auf die Kartenmarke der Stadt; es wird nichts von Google in die App geladen. Die Lage wurde nicht vor Ort geprüft.
- Der Spielplatz im Freibad ist nicht aufgenommen (nur mit Eintritt nutzbar).

### Rathaus und Gebrauchtwaren (geprüft am 22.12.2026, redaktionell, kein automatischer Abruf)

- [Serviceportal der Stadt Verl](https://www.verl.de/serviceportal?ansicht=alle-dienstleistungen): 31 häufige Anliegen in `development/rathaus.mjs`, je Eintragsnummer und eigener kurzer Name. Jede Nummer im Portal geöffnet und mit dem Seitentitel verglichen. Keine Texte, Namen oder Telefonnummern übernommen.
- [Gebrauchtwarenkaufhaus | Abholung von Gebrauchtwaren](https://www.verl.de/serviceportal?ansicht=dienstleistung&eintrag=169): Abgabe samstags 8–13 Uhr am Wertstoffhof, Ewersweg 5; Abholung auf Anmeldung.

### Ortsverzeichnis: Ergänzung vom 22.12.2026 (redaktionell, kein automatischer Abruf)

- [Branchenverzeichnis der Stadt Verl](https://www.verl.de/wirtschaft-arbeit/branchenverzeichnis.html): Hauptquelle für Adresse, Geschäftsnummer, Website und Zeiten der neuen Betriebe; jeder Eintrag einzeln geöffnet und als Quelle verlinkt. Die dort genannten Websites wurden nicht einzeln aufgerufen.
- [TV Verl, Judo](https://tv-verl.de/judo/): Vereinssport, direkt geöffnet.
- [Fahrschule Riewenherm Verl](https://www.fahrschule-riewenherm.de/standort/verl), [Kaunitz](https://www.fahrschule-riewenherm.de/standort/kaunitz) und [WTplus Akademie (EWTO)](https://schulen.ewto.de/33415-verl/): nur über Suchmaschinen-Auszüge der Anbieterseiten belegt, Seiten nicht direkt geöffnet.
- [Rechtsanwaltsregister](https://www.rechtsanwaltsregister.org/) und [Notarsuche](https://www.notar.de/notarsuche/notarsuche): offizielle Verzeichnisse, nur verlinkt.
- Nicht aufgenommen, weil keine Originalquelle belegbar war: KiK, TEDi, SPEED.FIT, Bäckerei Vorbeck, Pumpernickelbäckerei (nur Einkaufsführer 2023), Kneipen aus reinen Drittverzeichnissen. Super-Schnäppchen bleibt ohne Originalquelle (Telefon unbestätigt).


### Neue Westfälische

In `news-source.mjs` ist die Neue Westfälische nicht als automatische Quelle registriert. Die News zeigen standardmäßig die letzten 30 Tage. Der ältere redaktionelle Verweis auf den Verler See steht im Archiv. Der Jahresrückblick vom 28.12.2026 ist ein einzelner Quellenlink. Das angezeigte Veröffentlichungsdatum stammt aus dem vom Betreiber bereitgestellten Screenshot der Originalseite. [Originalartikel zum Jahresrückblick](https://www.nw.de/lokal/kreis_guetersloh/verl/24492873_Aerger-um-Autofriedhoefe-Trauer-um-Altbuergermeister-und-Starkregen-Das-Jahr-2026-in-Verl.html)

Die geprüften Verlagsseiten lieferten HTTP 403. Die [robots.txt des Verlags](https://www.nw.de/robots.txt) schließt KI-Crawler aus. Eine RSS-Adresse allein würde keine Freigabe zur Übernahme in die App belegen.

Redaktioneller Weg: Einzelne rechtmäßig öffentlich zugängliche Originalseiten manuell verlinken. Dafür eine eigene sachliche Themenzeile, Datum und Anbieter erfassen. Ergänzende Fakten möglichst aus einer frei zugänglichen amtlichen Originalquelle belegen und diese gesondert verlinken. Für regelmäßige automatische Übernahme beim Verlag eine ausdrückliche Freigabe samt Feed-Adresse und Nutzungsbedingungen einholen. Geschützte Texte, Teaser und Bilder bleiben beim Verlag. Eine Zugangsbeschränkung nur kennzeichnen, wenn sie am konkreten Artikel bestätigt ist.
