import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {RATHAUS,RATHAUS_ALL,RATHAUS_CHECKED,SECONDHAND_URL,rathausURL} from './rathaus.mjs';
import {excludedService} from './city-search.mjs';
import {searchApp} from './app-search.mjs';
const read=name=>fs.readFileSync(new URL(name,import.meta.url),'utf8');
const entries=RATHAUS.flatMap(([,list])=>list);

test('Rathaus: jeder Eintrag einmal, mit Link ins Serviceportal der Stadt',()=>{
 assert.ok(entries.length>=25);
 assert.equal(new Set(entries.map(([label])=>label)).size,entries.length);
 assert.equal(new Set(entries.map(([,id])=>id)).size,entries.length);
 for(const [,id] of entries)assert.match(rathausURL(id),/^https:\/\/www\.verl\.de\/serviceportal\?ansicht=dienstleistung&eintrag=\d+$/);
 assert.match(RATHAUS_ALL,/ansicht=alle-dienstleistungen$/);
 assert.ok(Date.parse(RATHAUS_CHECKED));
});
test('Rathaus: ausgeblendete Leistungen bleiben ausgeblendet',()=>{
 for(const [label,id] of entries){assert.ok(!excludedService(label),label);assert.ok(![6,75,80].includes(id),label);}
});
test('Rathaus und Gebrauchtwaren: keine Namen, Telefonnummern oder E-Mail-Adressen übernommen',()=>{
 for(const name of ['rathaus.mjs','Rathaus.tsx','Market.tsx'])
  assert.doesNotMatch(read(name),/[a-z0-9._-]+@[a-z0-9-]+\.[a-z]{2,}|\bHerr\b|\bFrau\b|0\d{3,4}\s*[\/ -]?\s*\d{5,}/i,name);
 assert.match(SECONDHAND_URL,/eintrag=169$/);
});
test('SC Verl steht bei A–Z unter Freizeit & Gemeinschaft, Rathaus ist auffindbar',()=>{
 const abc=JSON.parse(read('../verl-abc.json'));
 const sc=abc.items.find(x=>x.id==='abc-sc-verl');
 assert.equal(sc.group,'Freizeit & Gemeinschaft');assert.equal(sc.app.tab,'sc');
 assert.equal(searchApp('Rathaus',{},'2026-12-22').some(x=>x.section==='rathaus'),true);
});
