import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {searchApp} from './app-search.mjs';
import {BOOKSHELVES,LIBRARY} from './discovery.mjs';
const source=name=>fs.readFileSync(new URL(name,import.meta.url),'utf8');

test('Finden & Teilen: keine Kleinanzeigen, Auto- oder Immobiliensuche mehr',()=>{
 for(const name of ['Market.tsx','discovery.mjs','app-search.mjs','Dashboard.tsx'])
  assert.doesNotMatch(source(name),/kleinanzeigen\.de|immobilienscout|immowelt|autoscout|mobile\.de|market-utils|gebraucht kaufen/i,name);
 for(const q of ['Kleinanzeigen','Mietwohnung','Gebrauchtwagen','Immobilien','Autos'])
  // Ein nur ähnlich geschriebener Treffer (Gebrauchtwagen ≈ Gebrauchtwarenkaufhaus) ist erlaubt.
  assert.deepEqual(searchApp(q,{},'2026-12-22').filter(x=>x.section==='market'&&!x.approximate),[],q);
});
test('Finden & Teilen: neue Inhalte sind über die App-Suche auffindbar',()=>{
 for(const [q,id] of [['Bibliothek der Dinge','library-lending'],['ausleihen Spiele','library-lending'],['Bücherschrank','bookshelves'],['Montessoriweg','bookshelves'],['Finden & Teilen','finding']]){
  const top=searchApp(q,{},'2026-12-22')[0];
  assert.equal(top?.id,id,q);assert.equal(top.section,'market',q);
 }
});
test('Gebrauchtwarenkaufhaus ist neben den Secondhand-Läden auffindbar',()=>{
 assert.equal(searchApp('Gebrauchtwarenkaufhaus',{},'2026-12-22')[0]?.id,'secondhand');
 assert.ok(searchApp('Secondhand',{},'2026-12-22').some(x=>x.id==='secondhand'&&x.section==='market'));
});
test('Räume mieten bleibt auffindbar',()=>{
 assert.ok(searchApp('Raum mieten',{},'2026-12-22').some(x=>x.section==='rooms'));
});
test('Bücherschränke: je ein belegter Standort pro Ortsteil mit Quelle',()=>{
 assert.deepEqual(BOOKSHELVES.items.map(x=>x.district),['Bornholte-Bahnhof','Kaunitz','Sürenheide','Verl']);
 assert.ok(BOOKSHELVES.items.every(x=>x.place));
 for(const url of [BOOKSHELVES.source,BOOKSHELVES.news])assert.match(url,/^https:\/\/www\.verl\.de\//);
 assert.equal(LIBRARY.address,'Hauptstraße 15, 33415 Verl');
});
