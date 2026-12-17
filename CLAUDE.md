# Verl kompakt – Projektanleitung für Claude Code

## Projekt und Ziel
- Dieses Repository (johann030188/verl-kompakt) ist der bestehende bearbeitbare Quellcode von Verl kompakt, dem unabhängigen privaten Lokalportal für Verl von Johann Klass.
- Arbeite am vorhandenen Projekt; baue nicht nur anhand eines Screenshots eine neue App. Der vom Betreiber im Gespräch bereitgestellte Master-Prompt beschreibt die aktuellen Produktwünsche. Seine neuesten konkreten Anforderungen haben Vorrang. Bei Widersprüchen offen nachfragen.
- Bestehende Funktionen, App-Links, PWA, lokale Einstellungen, Quellen, deutsche/russische Sprachpakete und Daten erhalten. Keine ungefragte Entfernung oder Migration zu einem anderen Anbieter.

## Technische Orientierung
- Bearbeitbarer React/TypeScript-Code, CSS und Tests liegen unter `development/`. Die Dateien `index-*.js` und `index-*.css` im Repository-Stamm sind erzeugte Bundles; diese nicht als primären Quellcode bearbeiten.
- Öffentliche Inhaltsdateien, Quell-Adapter, Wartungsskripte, Kalender und PWA-Konfiguration liegen im Repository-Stamm. `README.md`, `development/README.md`, `development/build.mjs`, `development/package.json` und `.github/workflows/pages.yml` zuerst lesen.
- Mit Node.js 22 oder neuer aus dem Repository-Stamm:
  1. `npm --prefix development install`
  2. `node --test development/*.test.mjs`
  3. `npm --prefix development run build`
- Der Build aktualisiert die veröffentlichte `index.html` und ihre gebündelten JS-/CSS-Dateien. Speichere die zugehörigen tatsächlich referenzierten Build-Artefakte zusammen mit den Quelländerungen, damit die GitHub-Pages-Fassung nicht auf dem alten Bundle bleibt. Keine Zugangsdaten, node_modules oder temporären Build-Ordner einchecken. Alte Bundles gemäß vorhandenem Build-Verfahren erhalten.
- Prüfe, dass die Build-Dateien die bestehende GitHub-Pages-Basis `/verl-kompakt/` und die PWA-URL beibehalten. Änderungen an Service Worker, Cache, Manifest oder Veröffentlichung nur wenn nötig und getestet.

## Arbeitsablauf
- Am Repository arbeiten mehrere KI-Assistenten (Claude und ChatGPT/Codex). Die gemeinsamen Absprachen stehen in `AGENTS.md` (eigene Branches `claude/…`, vor dem Start offene Pull Requests prüfen, fremde Branches und Pull Requests nicht ändern oder zusammenführen).
- Vor jedem Eingriff den aktuellen Stand des Repositories prüfen. Auf einem eigenen Arbeitsbranch arbeiten; Änderungen, Tests und offene Punkte im Pull Request dokumentieren. Veröffentlichung/Übernahme nach main durch den Betreiber oder nach seiner ausdrücklichen Freigabe.
- Das vorhandene GitHub-Actions-Workflow `.github/workflows/pages.yml` ist für die GitHub-Pages-Veröffentlichung und Datenpflege vorgesehen. Erfolg des Builds und der Bereitstellung prüfen, keine Veröffentlichung nur versprechen. Die separate unter chatgpt.site gehostete Site ist nicht automatisch mit diesem GitHub-Deployment gleichzusetzen. Nicht behaupten, diese Site verändert zu haben, sofern ihre Aktualisierung nicht nachgewiesen ist.
- Keine Zeitplanung, öffentliche Sichtbarkeit, Hosting-Konfiguration, Daten- oder Repository-Berechtigung ändern, sofern dies nicht konkret beauftragt wurde. Niemals Schreibzugriff für anonyme Besucher erteilen; nur autorisierte GitHub-Verbindungen verwenden.
- Prüfe insbesondere Suche mit Tippfehlern und Synonymen (dostehaus, ewims, bibiliothek, Kompost/Grünschnitt/Marienstraße), mobile Navigation, Sprachwechsel, Abfallkalender, Kalenderexport, Termine, Quellenstatus und bestehende Tests.

## Daten, Datenschutz und öffentliche Inhalte
- Geprüfte echte Originalquellen, tatsächliche Datenstände und belegte Termine/Öffnungszeiten verwenden; veraltete oder nicht erreichbare Quellen transparent kennzeichnen. Keine erfundenen Daten oder simulierten Live-Abrufe.
- Wichtig: Abschnitt „Regeln für die öffentliche Inhaltsfassung“ in README.md und `public-data-policy.mjs` beachten. Stadtlogo und fremde Texte/Fotos nicht ohne Nutzungsrecht verwenden; kein amtlicher Anschein. Keine identifizierenden Polizeidaten. Kein Tracking, keine privaten Adressen/Familiendaten, keine Secrets oder nicht freigegebenen personenbezogenen Angaben im öffentlichen Repository.
- Die private Abfallkalender-Seite und andere private Projekte gehören nicht zum öffentlich zu bearbeitenden Portal. Daten für private Nutzungen nicht versehentlich veröffentlichen.
- Keine kostenpflichtigen Dienste oder externen Übermittlungen ohne Freigabe des Betreibers.
