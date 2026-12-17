# Übergabe des ChatGPT-Livestands – 16.12.2026

- Quelle: tatsächlich veröffentlichte Site `verl-kompakt-johann.workspace-vo-7025.chatgpt.site`, Version 11; veröffentlichter Git-Commit `70000261107dbbfd9ec38233743b4154688255b7` (letzte Codeänderung am 14.12.2026).
- GitHub-Ausgangsstand: `d8ed0d994c2a7f895ad9c3d0422942ed2d44ea69` (`main` zum Zeitpunkt des Abrufs). Die Site basierte auf `07e7203c85488969f525b7a9f71cf1267bd00096`. Dieser Branch erhält die zusätzliche CLAUDE.md von main. Keine Änderung an main, an der Workflow-Datei oder den GitHub-Einstellungen durch diesen Import.

## Was tatsächlich wiederhergestellt wurde

Die Sites-Quellablage enthielt **nicht** das vollständige React-Projekt, sondern die fertige statische Ausgabe und einen Patch relativ zum oben genannten Upstream-Commit. Die lesbaren Änderungen des Patches wurden auf `development/` und die zwei veränderten Module im Stamm (`police-source.mjs`, `public-data-policy.mjs`) angewandt. Die vollständigen unveränderten Komponenten, CSS, Tests und `package.json` stammen vom GitHub-Ausgangsstand. Die zusätzlichen Tests und öffentlich belegten Kontaktverzeichnisdaten aus der Site-Quellablage wurden übernommen.

Die abschließenden Änderungen vom 14.12. lagen direkt im fertigen JS-Bundle und in den drei separaten CSS-/JS-Dateien vor. Die folgenden Änderungen sind wieder in lesbarer Form in `development/Dashboard.tsx` enthalten:

- Hauptnavigation Start, News, Termine, Familie, Service, Mehr sowie Projekt-/Unabhängigkeitshinweis und Schriftgrößeneinstellung aus dem Patch;
- robustes Laden, wenn digest.json vorübergehend ausfällt, mit dem Fallback `digest?.checkedAt || articles[0]?.checkedAt || data.lastDigestAt`;
- clientseitiges Nachladen jede Stunde statt alle drei Stunden;
- Startseiten-Aktionslabel „Abfallkalender“ und die Bezeichnungen „Aktuell in Verl“/„Alle Meldungen“;
- die echten, lesbaren Dateien `verl-start-dez14.css`, `safari-anmerkungen-v1.css` und `safari-anmerkungen-v1.js` sind samt Einbindung in `development/build.mjs` enthalten. Die Safari-Anmerkungen bleiben lokal im Browser und werden nur mit `?anmerkungen=1` aktiviert.

`index-85e121c5495b.js` und `index-DVlzmODi.css` im Repo-Stamm sind **die unveränderten originalen Dateien der veröffentlichten Site**. `development/site-live-reference.html` ist die originale Live-HTML als Vergleichsreferenz, nicht der GitHub-Pages-Einstieg. `index.html` referenziert dagegen das neu aus dem bearbeitbaren Quellcode erzeugte GitHub-Pages-Bundle. Das CSS-Bundle ist identisch. Unterschiede im neu erzeugten JS-Bundle sind insbesondere der Hostingpfad und die aktuellen eingebetteten Daten; ein bytegleicher JS-Rebuild war nicht das Abnahmekriterium. Standalone-Root-Build bei Bedarf mit `VERL_BASE=/ npm --prefix development run build`, Standard für GitHub Pages ist `/verl-kompakt/`.

## Daten und bewusst beibehaltene Grenze des öffentlichen Repositorys

Die veröffentlichten JSON-Dateien wurden aus der Site übernommen (inkl. departures, digest, Droste, Veranstaltungspreise und -tipps, Familienguide, Öffnungszeiten, Restaurants, Russisch/Sprachdaten und Wetter); unveränderte Dateien sind bereits auf main. Eine konkrete Abweichung ist erforderlich, weil der vormals private Live-Stand vom 14.12. die Schutzregeln des öffentlichen Code-Repositorys nicht vollständig erfüllte:

- `articles.json`: bestehende Funktion `publicArticles()` angewandt: 142 -> 138 Nachrichten; vier Polizeifälle bzw. sensible Meldungen aus dem allgemeinen Nachrichtenarchiv entfernt, fünf weitere als Quellenhinweis gemäß der bisherigen Regel verkürzt.
- `live.json`: nur den Polizeibereich mittels `publicPoliceRows()` neutralisiert und befristet (7 -> 3 Einträge; Stand 16.12.). Alle übrigen Daten unverändert inhaltlich übernommen. Die normale öffentliche Polizei-Rubrik bleibt vorhanden. Der exakte Live-Bundle-Originalstand enthält 133 bereits richtlinienkonforme eingebettete Artikel, drei neutrale Polizeireihen und keine privaten Abfuhrdaten.
- Kein privater Abfallkalender, keine Haushaltseinträge, Zugangsdaten, separate private Hosting-Konfiguration, keine ungefilterte Patch-Datei, kein `node_modules`, keine Build-Verzeichnisse. Die allgemeine browserlokale Abfallimport-Funktion ist weiterhin Teil der App.

## Reproduktion und Prüfung

1. `npm --prefix development install`
2. `npm --prefix development run build`
3. `node --test development/*.test.mjs`

Zum Import geprüft mit Node 24, Vite 8.0.13: Produktionsbuild erfolgreich (Warnung über großes JS-Bundle); **49/49 Tests bestanden**, einschließlich Tests auf das originale ausgelieferte JS-Bundle und lesbaren Quellcode für Kompost-/Marienstraße-Suche. Alle referenzierten Root-Dateien sind vorhanden. Ein separater Browser- oder echter iPhone-Safari-Test und der visuelle Vergleich gegen die laufende Site wurden nicht ausgeführt.

**Achtung:** Der Workflow auf main ist weiterhin der vorherige Drei-Stunden-Plan; dieser Import ändert den serverseitigen Veröffentlichungs-/Abrufplan nicht. Der neue stündliche Timer im Frontend ist kein serverseitiger Quellenabruf. Der öffentliche ChatGPT-Site-Link ist von der GitHub-Pages-Veröffentlichung technisch getrennt. Diesen Branch zunächst mit Claude prüfen, nicht automatisch mit main zusammenführen.
