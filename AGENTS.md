# Verl kompakt – Anleitung für KI-Assistenten (ChatGPT/Codex, Claude und andere)

An diesem Repository arbeiten mehrere KI-Assistenten im Auftrag des Betreibers Johann Klass. Diese Datei gilt für alle. Die ausführliche Projektanleitung steht in `CLAUDE.md`. Sie gilt genauso für jeden anderen Assistenten und ist vor der ersten Änderung zu lesen, ebenso `README.md` (Abschnitt „Regeln für die öffentliche Inhaltsfassung“), `docs/ANFORDERUNGEN-STATUS.md` und `docs/QUELLEN.md`.

## Wo gearbeitet wird
- Die echte App ist die GitHub-Pages-Fassung dieses Repositorys: https://johann030188.github.io/verl-kompakt/ (Basis `/verl-kompakt/`).
- Die Kopie unter chatgpt.site ist ein alter, getrennter Stand. Änderungen dort erreichen die App nicht. Dort nicht weiterarbeiten.
- Bearbeitbarer Quellcode liegt in `development/`. Die Dateien `index-*.js`, `index-*.css` und `ui-xx-*.js` im Stamm sind erzeugte Bundles und werden nicht von Hand bearbeitet.

## Zusammenarbeit mehrerer Assistenten
1. **Eigener Branch, nie direkt auf `main`.** Claude nutzt `claude/…`, ChatGPT/Codex `chatgpt/…` oder `codex/…`. Jede Änderung geht als Pull Request mit Beschreibung, Tests und offenen Punkten.
2. **Vor dem Start nachsehen:** neuesten Stand von `main` holen und die offenen Pull Requests ansehen. Arbeitet ein anderer Assistent bereits am selben Thema oder an denselben Dateien, nicht parallel anfangen, sondern beim Betreiber nachfragen.
3. **Fremde Branches und Pull Requests nicht ändern, schließen, zusammenführen oder per Force-Push überschreiben.** Hinweise zu fremden Änderungen gehören als Kommentar in den Pull Request oder an den Betreiber. Einzige Ausnahme ist die Prüfung durch Claude (siehe unten).
4. **Übernahme nach `main` nur durch den Betreiber oder mit seiner ausdrücklichen Freigabe für den jeweiligen Assistenten.** Die Freigabe eines Assistenten gilt nicht für einen anderen. ChatGPT/Codex übernimmt eigene Pull Requests nicht selbst nach `main`, sondern lässt sie offen für die Prüfung.
5. **Der stündliche Workflow schreibt Datenstände nach `main`** (z. B. `live.json`, `opening-hours.json`, `restaurants.json`, `weather.json`). Diese Dateien nicht von Hand „aufräumen“. Vor dem Pull Request auf den aktuellen `main` rebasen. Bei Konflikten in `index.html` oder Bundles nicht von Hand mischen, sondern nach dem Rebase neu bauen.
6. **Kleine, abgeschlossene Schritte.** Lieber mehrere kurze Pull Requests als einen großen, damit sich die Assistenten nicht gegenseitig blockieren.
7. **Dokumentation mitführen:** Fortschritt in `docs/ANFORDERUNGEN-STATUS.md`, neue oder geänderte Quellen in `docs/QUELLEN.md`.

## Prüfung der Pull Requests von ChatGPT/Codex
Damit der Betreiber möglichst wenig Arbeit hat, prüft Claude offene Pull Requests von ChatGPT/Codex mehrmals täglich (Freigabe des Betreibers vom 17.12.2026):
- Geprüft werden die Regeln dieser Datei, `CLAUDE.md` und `README.md` sowie die Tests (CI und lokal).
- **In Ordnung:** Claude übernimmt den Pull Request nach `main` und prüft die Live-Seite.
- **Kleine Mängel:** Claude übernimmt die Änderungen zusammen mit den Korrekturen in einem eigenen Pull Request auf Basis des ChatGPT-Branches. Der ursprüngliche Pull Request gilt danach auf GitHub als übernommen.
- **Grundsätzliche Fragen** (neue Dienste, Kosten, Datenschutz, Entfernen von Funktionen): Claude schreibt einen Kommentar in den Pull Request und fragt den Betreiber.

Für ChatGPT/Codex heißt das: Pull Request mit verständlicher Beschreibung öffnen, Tests nennen, offene Punkte aufschreiben, nicht selbst zusammenführen. Kommentare im Pull Request beachten.

## Bauen und Testen (Node.js 22 oder neuer, aus dem Repository-Stamm)
1. `npm --prefix development install`
2. `node --test development/*.test.mjs`
3. `npm --prefix development run build` – aktualisiert `index.html` und die Bundles im Stamm. Nur die tatsächlich von `index.html` referenzierten neuen Bundles zusammen mit der Quelländerung einchecken, alte Bundles nicht löschen.
4. Browsertests: `cd development && node --test e2e/app.e2e.mjs` (Playwright mit Chromium; WebKit, falls installiert).

Der Workflow `.github/workflows/tests.yml` führt Unit- und Browsertests (Chromium und WebKit) bei jedem Pull Request aus. Ein Pull Request mit roten Tests wird nicht übernommen.

## Unverzichtbare Regeln (Kurzfassung, Einzelheiten in `CLAUDE.md` und `README.md`)
- Bestehende Funktionen, App-Links, PWA, lokale Einstellungen, Quellen und die Sprachen (Deutsch, Russisch, Englisch, Türkisch- und Arabisch-Vorschau) erhalten.
- Nur geprüfte echte Originalquellen. Nichts erfinden, keine simulierten Live-Daten. Veraltete Stände ehrlich kennzeichnen.
- Kein Tracking, keine Konten, keine kostenpflichtigen Dienste und keine neuen externen Übermittlungen ohne Freigabe des Betreibers.
- Keine Zugangsdaten, Schlüssel, privaten Adressen, privaten Kontaktdaten oder Familiendaten in öffentliche Dateien oder den Browsercode. Keine Namen von Inhabern, Mitarbeitenden der Stadt oder anderen Privatpersonen.
- Fremde Texte, Fotos und Logos nur mit Nutzungsrecht. Kein amtlicher Anschein, die App ist ein privates, unabhängiges Angebot.
- Zeitplan, Hosting, Sichtbarkeit und Berechtigungen des Repositorys nur auf konkreten Auftrag ändern. Niemals Schreibzugriff für anonyme Besucher.
- Feedback-Formular erst, wenn der Betreiber Impressum und Datenschutz freigegeben hat.

## Datenpflege, die Menschen oder Assistenten übernehmen
- **Restaurantzeiten:** `refresh-restaurants.mjs` vergleicht den Zeiten-Abschnitt jeder Restaurantseite mit dem geprüften Fingerabdruck (`hoursCheck.fingerprint` in `restaurants.json`). Steht ein Eintrag auf `changed` oder `pending`: Restaurantseite prüfen, `week`/`notes` anpassen und erst dann `hoursCheck.candidate.hash` als `fingerprint` übernehmen.
- Neue Einträge im Orte-Verzeichnis nur einzeln aus Originalquellen, nie ganze Verzeichnisse kopieren.
