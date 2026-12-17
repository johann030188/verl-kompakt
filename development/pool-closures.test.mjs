import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePool,poolClosures} from '../sources.mjs';
import {publicHours} from './pool-state.mjs';

// Aufbau wie die Hallenbad-Seite der Stadt Verl (gekürzt, eigene Testtexte).
const DAYS=['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'];
const page=extra=>`<html><body><table><tr><th>Tag</th><th>Uhrzeit</th></tr>${DAYS.map(d=>`<tr><td>${d}</td><td>6 bis 8 Uhr und 14 bis 21 Uhr</td></tr>`).join('')}</table>
<table><tr><td>Einzelkarte (für Freibad und Hallenbad)</td></tr><tr><td>Kombi-12er Karte (für Freibad und Hallenbad)</td></tr><tr><td>Kombi-Jahreskarte (für Freibad und Hallenbad, personalisiert)</td></tr><tr><td>Saisonkarte (nur Freibad)</td></tr></table>
${extra}
<p><strong>Wasserparcours im Hallenbad</strong><br>Samstags von 14 bis 17 Uhr.</p><ul><li>19. Dezember</li><li>9. Januar</li><li>23. Januar</li></ul></body></html>`;
const closure='<p><strong>Hallenbad vom 23. Dezember bis 6. Januar geschlossen</strong><br>Wartung in den Weihnachtsferien.<br><strong>Letzter Öffnungstag vor der Schließung: </strong>Dienstag, 22. Dezember</p>';

test('Hallenbad: Schließzeit über den Jahreswechsel wird erkannt und ersetzt die Wochenzeiten', () => {
 const pool=parsePool(page(closure),'indoor','2026-12-17T21:00:00.000Z');
 assert.deepEqual(pool.closures,[{from:'2026-12-23',to:'2027-01-06',title:'Geschlossen'}]);
 assert.deepEqual(publicHours(pool,'2026-12-22','Dienstag'),[['06:00','08:00'],['14:00','21:00']]);
 assert.deepEqual(publicHours(pool,'2026-12-23','Mittwoch'),[]);
 assert.deepEqual(publicHours(pool,'2026-12-31','Donnerstag'),[]);
 assert.deepEqual(publicHours(pool,'2027-01-06','Mittwoch'),[]);
 assert.deepEqual(publicHours(pool,'2027-01-07','Donnerstag'),[['06:00','08:00'],['14:00','21:00']]);
 // Ohne Hinweis auf der Seite gibt es keine Schließzeit.
 assert.deepEqual(parsePool(page(''),'indoor','2026-12-17T21:00:00.000Z').closures,[]);
});

test('Hallenbad: Termine ohne Jahreszahl liegen nahe am Abrufdatum (Januar-Termine im Dezember gelesen)', () => {
 const pool=parsePool(page(''),'indoor','2026-12-17T21:00:00.000Z');
 assert.deepEqual(pool.play.map(p=>p.date),['2026-12-19','2027-01-09','2027-01-23']);
 // Im Januar gelesen gehört der Dezember zum Vorjahr; eine vergangene Schließzeit entfällt.
 assert.deepEqual(poolClosures(['Hallenbad vom 23. Dezember bis 6. Januar geschlossen'],'2027-01-03T10:00:00Z'),[{from:'2026-12-23',to:'2027-01-06',title:'Geschlossen'}]);
 assert.deepEqual(poolClosures(['Hallenbad vom 23. Dezember bis 6. Januar geschlossen'],'2027-01-08T10:00:00Z'),[]);
 assert.deepEqual(poolClosures(['Vom 3. bis 7. August geschlossen'],'2027-07-01T10:00:00Z'),[{from:'2027-08-03',to:'2027-08-07',title:'Geschlossen'}]);
 assert.deepEqual(poolClosures(['Am 3. August geöffnet, Sauna geschlossen'],'2027-07-01T10:00:00Z'),[]);
 assert.deepEqual(poolClosures(['Das Freibad ist vom 1. August 2027 bis 15. August 2027 wegen Wartung geschlossen.'],'2027-07-01T10:00:00Z'),[{from:'2027-08-01',to:'2027-08-15',title:'Geschlossen'}]);
});
