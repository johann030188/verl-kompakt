import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PLAYGROUNDS,PLAYGROUND_DISTRICTS,PLAYGROUND_SOURCES,playgroundPage,playgroundTitle,playgroundsIn,routeLink} from './playgrounds.mjs';
import {searchApp} from './app-search.mjs';
const read=name=>fs.readFileSync(new URL(name,import.meta.url),'utf8');

test('Spielplätze: 39 Plätze und ein Spielpunkt wie im städtischen Bericht, ohne Freibad',()=>{
 assert.equal(PLAYGROUNDS.length,40);
 assert.equal(new Set(PLAYGROUNDS.map(x=>x.id)).size,40);
 assert.doesNotMatch(JSON.stringify(PLAYGROUNDS),/im-freibad|Im Freibad/);
 assert.equal(PLAYGROUND_DISTRICTS.reduce((n,d)=>n+playgroundsIn(d).length,0),40);
 assert.deepEqual([...PLAYGROUND_DISTRICTS],[...PLAYGROUND_DISTRICTS].sort((a,b)=>a.localeCompare(b,'de')));
});
test('Spielplätze: Adresse, höchstens zwei Besonderheiten und Stadtquelle, keine geratenen Hausnummern',()=>{
 for(const x of PLAYGROUNDS){
  assert.ok(x.address,x.id);assert.ok(x.features.length>=1&&x.features.length<=2,x.id);
  if(x.page)assert.match(playgroundPage(x),/^https:\/\/www\.verl\.de\/wohnen-leben\/angebote-fuer-kinder\/spielplaetze\/spielplatz-[a-z-]+\.html$/);
  else assert.ok(x.reportPages&&!x.geo,x.id);
 }
 // Nur beim Hagenbrock nennt die Stadt eine Hausnummer.
 assert.deepEqual(PLAYGROUNDS.filter(x=>/\d+[a-z]?, 33415/.test(x.address)&&!/^\D+, 33415/.test(x.address)).map(x=>x.id),['hagenbrock']);
 assert.match(PLAYGROUND_SOURCES.report,/^https:\/\/www\.verl\.de\/.*Spielplatzbedarfsbericht_2026\.pdf$/);
});
test('Spielplätze: Route nur mit Kartenmarke der Stadt, als einfacher Link in Verl',()=>{
 const linked=PLAYGROUNDS.filter(x=>routeLink(x));
 assert.equal(linked.length,37);
 for(const x of linked){
  const [lat,lon]=x.geo;assert.ok(lat>51.84&&lat<51.92&&lon>8.44&&lon<8.60,x.id);
  assert.equal(routeLink(x),`https://www.google.com/maps/dir/?api=1&destination=${lat}%2C${lon}`);
 }
 assert.equal(new Set(linked.map(x=>x.geo.join())).size,37,'keine doppelte Marke');
 assert.doesNotMatch(read('Playgrounds.tsx'),/<iframe|<img|maps\.googleapis/);
});
test('Spielplätze: über die App-Suche auffindbar',()=>{
 const top=q=>searchApp(q,{},'2026-12-22')[0];
 assert.equal(top('Spielplätze').id,'playgrounds');
 for(const [q,id] of [['Spielplatz Pirolweg','pirolweg'],['Trakehner','trakehner-strasse'],['Spielpunkt Marktplatz','spielpunkt-marktplatz']]){
  const hit=top(q);assert.equal(hit.id,id,q);assert.equal(hit.section,'playgrounds',q);
 }
 assert.equal(playgroundTitle(PLAYGROUNDS.find(x=>x.id==='grillenstrasse-klein')),'Spielplatz Grillenstraße (Kleiner Platz)');
});
