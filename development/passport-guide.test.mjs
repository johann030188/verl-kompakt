import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PASSPORT_CHECKED_ON, PASSPORT_SOURCES} from '../passport-source.mjs';
import {wantsPassportGuide} from './passport-guide.mjs';

test('Reisepass-Suche erkennt Kinderreisepass, Tippfehler und die App-Sprachen', () => {
  for (const q of ['Reisepass beantragen', 'Kinderreisepass', 'Kinder Reise Pass', 'Reisepas', 'Express-Pass', 'passport for a child', 'детский загранпаспорт', 'Çocuk pasaportu', 'جوازُ السفر']) {
    assert.equal(wantsPassportGuide(q), true, q);
  }
  for (const q of ['', 'Pass', 'Familienpass', 'Sportpass', 'Personalausweis', 'Passepartout', 'Expressbus']) {
    assert.equal(wantsPassportGuide(q), false, q);
  }
});

test('Die Checkliste verlinkt je eine offizielle städtische Originalquelle und ist in allen App-Sprachen verfügbar', () => {
  for (const [type,id] of [['passport','44'],['child','17']]) {
    const source = new URL(PASSPORT_SOURCES[type]);
    assert.equal(source.origin, 'https://www.verl.de');
    assert.equal(source.pathname, '/serviceportal');
    assert.equal(source.searchParams.get('ansicht'), 'dienstleistung');
    assert.equal(source.searchParams.get('eintrag'), id);
  }
  assert.match(PASSPORT_CHECKED_ON, /^\d{4}-\d{2}-\d{2}$/);
  for (const lang of ['ru','en','tr','ar']) {
    const ui = JSON.parse(readFileSync(new URL('../ui-'+lang+'.json', import.meta.url), 'utf8'));
    for (const key of ['Reisepass beantragen: Checkliste','Reisepass: kurz vorbereitet','Infos zum früheren Kinderreisepass','37,50 € unter 24 Jahren (6 Jahre gültig)']) {
      assert.ok(ui[key] && ui[key] !== key, lang + ': ' + key);
    }
  }
});
