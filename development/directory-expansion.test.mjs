import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openingDirectory,findDirectoryPlaces} from './opening-directory.mjs';
import {searchApp} from './app-search.mjs';
import {hoursForDate} from './local-guide-utils.mjs';
const read=n=>JSON.parse(readFileSync(new URL('../'+n+'.json',import.meta.url)));
const data={openingHours:read('opening-hours'),restaurants:read('restaurants'),verlAbc:read('verl-abc')};
const entries=openingDirectory(data.openingHours,data.restaurants);
const listing=id=>entries.find(x=>x.id===id);

test('Neue Branchen und zusätzliche bestätigte Leistungen sind filterbar',()=>{
 for(const [group,id] of [
  ['Bestatter','bestattungen-kipshagen-kaunitz'],['Getränkemärkte','trinkgut-verl'],['Autohäuser','schroeder-team-verl'],
  ['Rad & Mobilität','zweirad-krax-verl'],['Waschanlagen','westerbarkei-waschpark-verl'],['Waschanlagen','star-tankstelle-verl'],
  ['Tankstellen','star-tankstelle-verl'],['Post & Paket','dpd-paketshop-bornholte'],['Post & Paket','pm-service-hermes-verl'],
  ['Post & Paket','dhl-kaunitz-702'],['Imbisse','doenerwerk-verl'],['Essen & Trinken','verler-grillhouse'],
  ['Banken','sparkasse-sb-suerenheide'],['Fotostudios','fotostudio-verl'],['Hörakustik','pro-optik-verl'],
  ['Optiker','pro-optik-verl'],['Lebensmittel','edeka-luening-kaunitz']
 ]){
  assert.ok(findDirectoryPlaces(entries,{group}).some(x=>x.id===id),group+': '+id);
  assert.match(listing(id).address,/33415 Verl$/);
  assert.equal(new URL(listing(id).sourceURL).protocol,'https:');
 }
 assert.equal(entries.filter(x=>x.id==='pro-optik-verl').length,1);
});
test('Synonyme und Tippfehler funktionieren lokal und in der Hauptsuche',()=>{
 for(const [query,id] of [
  ['Frisör','friseur-das-duo'],['Fisör','friseur-das-duo'],['Bank','volksbank-verl'],
  ['Sparkasse','sparkasse-sb-suerenheide'],['Saprkasse','sparkasse-sb-suerenheide'],
  ['Tanke','star-tankstelle-verl'],['Tnakstelle','star-tankstelle-verl'],
  ['Paket','pm-service-hermes-verl'],['Paketsop','dpd-paketshop-bornholte'],['DPD','dpd-paketshop-bornholte'],
  ['Elli Markt','edeka-luening-kaunitz'],['Elli Markt','edeka-luening-suerenheide'],['SB Lüning','sb-luening-verl'],
  ['Farradladen','zweirad-krax-verl'],['Passfoto','fotostudio-verl'],['Autowäsche','westerbarkei-waschpark-verl']
 ]){
  assert.ok(findDirectoryPlaces(entries,{query}).some(x=>x.id===id),'Verzeichnis: '+query);
  assert.ok(searchApp(query,data).some(x=>x.id===id),'Hauptsuche: '+query);
 }
});
test('Schulen und Kitas bleiben in Verl von A bis Z, ohne zusätzliche Ortskarten',()=>{
 for(const [query,id] of [['Schulen','abc-schulen'],['Grundschule','abc-schulen'],['Kita','abc-kitas'],['Kindergraten','abc-kitas']]){
  assert.ok(searchApp(query,data).some(x=>x.id===id&&x.section==='abc'),query);
  assert.equal(listing(id),undefined);
 }
});
test('Nicht belegte Zeiten bleiben leer und unbestimmte Schlusszeiten bleiben offen',()=>{
 for(const id of ['dpd-paketshop-bornholte','pm-service-hermes-verl','bestattungen-kipshagen-kaunitz','sparkasse-sb-suerenheide','westerbarkei-waschpark-verl'])
  assert.equal(listing(id).week,undefined,id);
 assert.deepEqual(hoursForDate(listing('verler-grillhouse'),'2026-12-21'),[['10:00','14:00'],['17:00',null]]);
 assert.equal(hoursForDate(listing('fotostudio-verl'),'2026-12-21'),null);
 assert.deepEqual(hoursForDate(listing('edeka-luening-kaunitz'),'2026-12-25'),[]);
 assert.deepEqual(hoursForDate(listing('zweirad-krax-verl'),'2026-12-22'),[['09:00','12:30'],['14:30','18:30']]);
});
test('Neue sichtbare Branchenbegriffe stehen in allen Sprachpaketen',()=>{
 for(const lang of ['ru','en','tr','ar']){
  const pack=read('ui-'+lang);
  for(const key of ['Bestatter','Getränkemärkte','Autohäuser','Waschanlagen','Rad & Mobilität','Imbisse','Fotostudios'])
   assert.ok(pack[key],lang+': '+key);
 }
});
