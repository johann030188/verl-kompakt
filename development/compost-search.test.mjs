import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {searchApp} from './app-search.mjs';
import {openingDirectory} from './opening-directory.mjs';
const dist = new URL('../', import.meta.url);
// Exact December 14 live snapshot is stored in the repository root for comparison.
const html = readFileSync(new URL('site-live-reference.html', import.meta.url), 'utf8');
const src = /<script type="module" crossorigin src="\/([^"]+)"/.exec(html)[1];
const bundle = readFileSync(new URL(src, dist), 'utf8');
const end = bundle.lastIndexOf('(0,b.createRoot)');
assert.ok(end > 0);
const {search, fallback, directory} = runInNewContext(bundle.slice(0, end) + ';({search:Qi,fallback:Da,directory:Bt})', {
  document:{createElement:()=>({relList:{supports:()=>true}})},
  URL, URLSearchParams, console, setTimeout, clearTimeout
});
const entry = 'gartenabfallannahme-marienstrasse';
test('the shipped search finds Marienstraße using synonymous terms with both data paths', () => {
  const openingHours = JSON.parse(readFileSync(new URL('opening-hours.json', dist)));
  for (const data of [fallback, {...fallback, openingHours}]) {
    for (const term of ['Kompost','Kompost Kaunitz','Grünschnitt','Rasenschnitt','Marienstrasse']) {
      const match = search(term, data, '2026-12-12').find(x=>x.id===entry);
      assert.equal(match?.section, 'openings', term);
      assert.equal(match?.title, 'Gartenabfallannahme Marienstraße', term);
    }
    assert.ok(search('Kompost', data, '2026-12-12').some(x=>x.id==='waste'));
    assert.equal(search('Müll', data, '2026-12-12')[0]?.id,'waste');
    assert.equal(directory(data.openingHours, data.restaurants).find(x=>x.id===entry)?.address,'Marienstraße, Kaunitz');
  }
});

// Also check the reconstructed source rather than only the original released bundle.
test('readable source finds Marienstraße using synonymous terms', () => {
  const latest = {...JSON.parse(readFileSync(new URL('live.json', dist))),
    openingHours: JSON.parse(readFileSync(new URL('opening-hours.json', dist))),
    restaurants: JSON.parse(readFileSync(new URL('restaurants.json', dist)))};
  for (const term of ['Kompost','Kompost Kaunitz','Grünschnitt','Rasenschnitt','Marienstrasse']) {
    const match = searchApp(term, latest, '2026-12-12').find(x=>x.id===entry);
    assert.equal(match?.section, 'openings', term);
    assert.equal(match?.title, 'Gartenabfallannahme Marienstraße', term);
  }
  assert.ok(searchApp('Kompost', latest, '2026-12-12').some(x=>x.id==='waste'));
  assert.equal(openingDirectory(latest.openingHours, latest.restaurants).find(x=>x.id===entry)?.address,'Marienstraße, Kaunitz');
});

// The hourly refresh rebuilds opening-hours.json from OPENING_SOURCES. Search aliases that live only
// in the JSON file are lost on the next run, so every alias in the data must also exist in the config.
test('Suchbegriffe überstehen den stündlichen Öffnungszeiten-Abruf', async () => {
  const {OPENING_SOURCES} = await import('../opening-hours-source.mjs');
  const byId = new Map(OPENING_SOURCES.map(x=>[x.id,x]));
  const garden = byId.get(entry)?.aliases || '';
  for (const term of ['Kompost','Grünschnitt','Rasenschnitt','Laub']) assert.ok(garden.includes(term), term);
  assert.ok((byId.get('wertstoffhof-verl')?.aliases||'').includes('Recyclinghof'));
  const data = JSON.parse(readFileSync(new URL('opening-hours.json', dist)));
  for (const item of data.items) if (item.aliases && byId.has(item.id)) assert.equal(byId.get(item.id).aliases, item.aliases, item.id);
});
