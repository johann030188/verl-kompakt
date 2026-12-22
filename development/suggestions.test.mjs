import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {searchSuggestions} from './suggestions.mjs';
const read=name=>JSON.parse(fs.readFileSync(new URL('../'+name,import.meta.url),'utf8'));
const data={openingHours:read('opening-hours.json'),restaurants:read('restaurants.json')};
const titles=q=>searchSuggestions(q,data,'2026-12-22').map(x=>x.title);

test('Vorschläge: die Beispiele aus dem Auftrag',()=>{
 assert.equal(titles('Elektrob')[0],'Elektro Beckhoff · Standort Verl');
 assert.equal(titles('Kombi')[0],'Combi Verbrauchermarkt Verl');
 assert.equal(titles('Tiga')[0],'TIEGA · Tier- und Gartenwelt');
 assert.equal(titles('Heie')[0],'Zweirad Heier');
 const driving=searchSuggestions('Fahrsch',data,'2026-12-22');
 assert.deepEqual([driving[0].type,driving[0].title],['category','Fahrschulen']);
 const bakers=titles('Bäcker Kaunitz');
 assert.ok(bakers.length>=2,bakers.join(', '));
 assert.ok(bakers.every(t=>/Kaunitz/.test(t)&&/Liening|Schumacher|Bäcker|Brot/.test(t)),bakers.join(', '));
});
test('Vorschläge: ab zwei Zeichen, höchstens fünf, kleine Tippfehler, keine Treffer bei Unsinn',()=>{
 assert.deepEqual(titles('E'),[]);
 assert.ok(titles('Ba').length<=5&&titles('Ba').length>0);
 assert.equal(titles('Zweirad Heir')[0],'Zweirad Heier');
 assert.deepEqual(titles('qqxxzzyy'),[]);
});
test('Vorschläge arbeiten ohne Netz und ohne Speicher',()=>{
 const source=fs.readFileSync(new URL('suggestions.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(source,/fetch\(|localStorage|sessionStorage|sendBeacon|https?:\/\//);
});
