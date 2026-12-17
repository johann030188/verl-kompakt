import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCityWorks,worksStartDate,CITY_WORKS_TEXT} from '../mobility-source.mjs';

const page = `<main><h1>Übersicht über aktuelle Baustellen im Stadtgebiet</h1><p>Einleitung mit <a href="/x.pdf"><strong>Ausbauplanung</strong></a>.</p><hr>
<p><strong>Amselweg | ab 12. November</strong><br>Leitungsbau. Ab Donnerstag ist eine Vollsperrung nötig. Die Sperrung wird voraussichtlich bis Ende Februar/Anfang März 2027 dauern.</p><hr>
<p><strong>Gartenstraße | ab 29. Juni</strong><br>Der Bereich wird abschnittsweise voll gesperrt. Die Gartenabfallannahme bleibt über die gewohnten Wege erreichbar.</p><hr>
<p><strong>Feldweg | ab 30. September 2025 | </strong><a href="/updates.html"><strong>Weitere Infos</strong></a><br>Straßenendausbau in mehreren Abschnitten. Die Gesamtmaßnahme ist bis Ende 2026 vorgesehen.</p></main>`;
const now = new Date('2026-12-17T14:00:00Z');

test('city works: street, start, planned end, own short texts and link', () => {
  const rows = parseCityWorks(page, now, 'https://www.verl.de/baustellen.html');
  assert.deepEqual(rows.map(r => [r.id, r.title, r.startDate, r.period]), [
    ['stadt-amselweg-20261112', 'Amselweg: Straßensperrung', '2026-11-12', 'Seit 12. November 2026 · laut Stadt bis Ende Februar/Anfang März 2027 geplant'],
    ['stadt-gartenstrasse-20260629', 'Gartenstraße: Straßensperrung', '2026-06-29', 'Seit 29. Juni 2026'],
    ['stadt-feldweg-20250930', 'Feldweg: Baustelle', '2025-09-30', 'Seit 30. September 2025 · laut Stadt bis Ende 2026 geplant'],
  ]);
  assert.deepEqual(rows.map(r => r.summary), [CITY_WORKS_TEXT.closure, CITY_WORKS_TEXT.garden, CITY_WORKS_TEXT.works]);
  assert.ok(rows.every(r => r.source === 'Stadt Verl' && r.sourceURL === 'https://www.verl.de/baustellen.html' && r.endDate === null));
  // The city's own wording is not copied into the app.
  assert.ok(rows.every(r => !/Leitungsbau|Straßenendausbau|gewohnten Wege/.test(r.summary + r.title + r.period)));
});

test('city works: dates without a year are the latest past date (or announced within 60 days)', () => {
  assert.equal(worksStartDate('12. November', now), '2026-11-12');
  assert.equal(worksStartDate('5. Januar', now), '2027-01-05', 'announced works shortly after new year');
  assert.equal(worksStartDate('12. November', new Date('2027-01-20T10:00:00Z')), '2026-11-12');
  assert.equal(worksStartDate('30. September 2025', now), '2025-09-30');
  assert.equal(worksStartDate('irgendwann', now), null);
});

test('city works: an empty overview is valid, a changed page is reported as an error', () => {
  assert.deepEqual(parseCityWorks('<h1>Übersicht über aktuelle Baustellen im Stadtgebiet</h1><p>Derzeit keine Baustellen.</p>', now), []);
  assert.throws(() => parseCityWorks('<h1>Seite nicht gefunden</h1>', now), /nicht erkannt/);
});
