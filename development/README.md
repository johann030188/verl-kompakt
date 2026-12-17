# Web-App bauen

In diesem Ordner `npm install` und `npm run build` ausführen (Node 22 oder neuer). Der Build liest die aktuellen articles.json, digest.json und live.json aus dem Repository-Hauptverzeichnis und aktualisiert index.html sowie die neuen gebündelten JS-/CSS-Dateien dort. Alte Bundles bleiben für bereits installierte Apps erhalten. Die Inhaltsdateien und das PWA-Manifest werden nicht überschrieben.

Bäder und das offizielle Stadt-Themenverzeichnis werden stündlich durch sources.mjs und die bestehende GitHub-Aktion geprüft. Die Stadt-Suche nutzt zusätzlich die öffentliche, anonym erreichbare Suchschnittstelle des Serviceportals. Nur Dienstleistungsbezeichnungen und offizielle Zieladressen werden übernommen; keine Mitarbeiter-/Kontaktdaten und keine Artikeltexte. Bei Abruffehlern bleiben bestätigte Daten mit ihrem ursprünglichen Prüfzeitpunkt erhalten.

## Tests

Aus dem Repository-Hauptverzeichnis:

1. `node --test development/*.test.mjs` – Unit-Tests (Suche, Daten, Kalender, Übersetzung, Datenschutzregeln).
2. `npm --prefix development run build` – App bauen.
3. `npm --prefix development run test:e2e` – Browsertests gegen den eben gebauten Stand unter `/verl-kompakt/`: Handy- (iPhone 13, iPhone SE, Pixel 7), Tablet- und Desktopprofile, große Schrift, Pflicht-Suchbegriffe, Zurück und Nach-oben, Russisch, ICS-Export und Offline-Start.

Die Browsertests brauchen Playwright mit Chromium; ist WebKit (Safari-Engine) installiert (`npx playwright install webkit`), laufen die iPhone- und iPad-Profile darin, sonst in Chromium. Mit `E2E_REQUIRE_WEBKIT=1` schlägt der Lauf fehl, statt WebKit zu überspringen. `E2E_BASE_URL=https://johann030188.github.io/verl-kompakt/` prüft die veröffentlichte Seite statt des lokalen Builds.

Der Workflow `.github/workflows/tests.yml` führt alle drei Schritte bei jedem Pull Request aus, dort mit Chromium und WebKit. Er hat nur Leserechte und veröffentlicht nichts. Emulierte Geräte ersetzen keinen Test auf einem echten iPhone oder Android-Gerät.
