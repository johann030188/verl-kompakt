import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {findDirectoryPlaces,openingDirectory} from './opening-directory.mjs';
import {searchApp} from './app-search.mjs';
import {hoursForDate} from './local-guide-utils.mjs';
const store=Object.fromEntries(['opening-hours','restaurants'].map(name=>[name,JSON.parse(fs.readFileSync(new URL('../'+name+'.json',import.meta.url)))]));
test('opening directory separates public offices, food, non-food and confirmed restaurants',()=>{
 const rows=openingDirectory(store['opening-hours'],store.restaurants);
 assert.ok(rows.length>=35);
 assert.equal(findDirectoryPlaces(rows,{query:'Schumacher'}).filter(x=>x.id.startsWith('schumacher-')).length,4);
 assert.equal(hoursForDate(rows.find(x=>x.id==='schumacher-backerei-am-netto'),'2026-12-06')[0][1],'10:30');
 assert.equal(findDirectoryPlaces(rows,{group:'Ämter'}).length,3);
 // 12 laufend geprüfte Restaurantseiten plus 4 Einträge laut Stadtverzeichnis (Kastanienkrug, Osteria Gusto, La Luna, WunnersWat).
 assert.equal(findDirectoryPlaces(rows,{group:'Restaurants'}).length,16);
 assert.equal(findDirectoryPlaces(rows,{query:'wittkemper'})[0].id,'wittkemper-verl');
 assert.equal(findDirectoryPlaces(rows,{query:'ewims'})[0].id,'evims-verl');
 assert.equal(searchApp('Bürgerbüro',{openingHours:store['opening-hours']})[0].id,'buergerservice-verl');
});
test('Saturday public service, registry by appointment and holiday exceptions do not leak across places',()=>{
 const rows=openingDirectory(store['opening-hours'],store.restaurants), item=id=>rows.find(x=>x.id===id);
 assert.deepEqual(hoursForDate(item('rathaus-verl'),'2026-12-05'),[]);
 assert.deepEqual(hoursForDate(item('buergerservice-verl'),'2026-12-05'),[['09:30','12:00']]);
 assert.deepEqual(hoursForDate(item('standesamt-verl'),'2026-12-04'),[]);
 assert.deepEqual(hoursForDate(item('brotstube-verl'),'2026-12-24'),[['08:00','12:00']]);
 assert.deepEqual(hoursForDate(item('brotstube-verl'),'2026-12-28'),[]);
 assert.equal(hoursForDate(item('baeren-apotheke-verl'),'2026-12-06'),null);
});
test('Bibliothek uses its official published holiday schedules before the normal week',()=>{
 const item=openingDirectory(store['opening-hours'],store.restaurants).find(x=>x.id==='bibliothek-verl');
 for(const d of ['2026-12-24','2026-12-25','2026-12-26','2026-12-27','2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']){
  assert.deepEqual(hoursForDate(item,d),[],d);
  assert.deepEqual(hoursForDate(item,d,true),['2026-12-24','2026-12-31'].includes(d)?[]:[['08:00','20:00']],d);
 }
 assert.deepEqual(hoursForDate(item,'2027-01-04'),[['11:00','18:00']]);
 const result=searchApp('Bibliothek',{openingHours:store['opening-hours']}).find(x=>x.id===item.id);
 assert.ok(result);
});
test('bookable library rooms are discoverable without a misleading open-now status',()=>{
 const rows=openingDirectory(store['opening-hours'],store.restaurants);
 const id='besprechungsraeume-bibliothek-verl';
 const room=findDirectoryPlaces(rows,{group:'Coworking',query:'Lernraum'}).find(x=>x.id===id);
 assert.ok(room);
 assert.equal(room.sourceURL,'https://www.bibliothek.verl.de/de/service/raumbuchung.php');
 assert.equal(hoursForDate(room,'2026-12-07'),null);
 assert.ok(searchApp('Besprechungsraum',{openingHours:store['opening-hours']}).some(x=>x.id===id));
});
test('Coworking shows confirmed access and consultation hours rather than public walk-in hours',()=>{
 const rows=openingDirectory(store['opening-hours'],store.restaurants);
 const coworking=findDirectoryPlaces(rows,{group:'Coworking'});
 assert.equal(coworking.length,3);
 for(const room of coworking.filter(x=>x.id.startsWith('coworking-verl-'))){
  assert.match(room.availabilityLabel,/24\/7/);
  assert.match(room.notes.join(' '),/Mo–Fr 08:00–18:00/);
  assert.equal(hoursForDate(room,'2026-12-07'),null);
 }
 const library=coworking.find(x=>x.id.startsWith('besprechungsraeume'));
 assert.match(library.notes.join(' '),/ohne Ausweis.*Sa 10:00–14:00/);
 assert.match(library.notes.join(' '),/mit Open-Library-Ausweis:.*Mi\/So 08:00–20:00/);
});
test('Marienstraße December addendum supersedes the older autumn opening list',async()=>{
 const {parseGardenSpecial}=await import('../opening-hours-source.mjs');
 const notice='<h1>Gartenabfallannahme</h1><p>25.11.2026</p><p>NEU: Am Montag, 7. Dezember, von 14 bis 17 Uhr ein zusätzlicher Sonderöffnungstermin. Die Abgabe von Laub bleibt weiterhin kostenlos. Diese Regelung gilt noch bis zum 18. Dezember, dem letzten Öffnungstag der Annahmestelle in diesem Jahr.</p>';
 const extracted=parseGardenSpecial(notice);
 assert.equal(extracted.notesValidUntil,'2026-12-18');
 assert.deepEqual(extracted.specialHours,[{date:'2026-12-07',ranges:[['14:00','17:00']]},{date:'2026-12-25',ranges:[]}]);
 assert.throws(()=>parseGardenSpecial(notice.replace('7. Dezember','8. Dezember')));
 const item=store['opening-hours'].items.find(x=>x.id==='gartenabfallannahme-marienstrasse');
 assert.deepEqual(hoursForDate(item,'2026-12-07'),[['14:00','17:00']]);
 assert.deepEqual(hoursForDate(item,'2026-12-18'),[['14:00','19:00']]);
 assert.deepEqual(hoursForDate(item,'2026-12-25'),[]);
 assert.ok(searchApp('Gartenabfall Marienstraße',{openingHours:store['opening-hours']}).some(x=>x.id===item.id));
});

test('everyday branch words find directory entries without their own aliases', () => {
  const places = openingDirectory(store['opening-hours'], store.restaurants);
  const first = query => findDirectoryPlaces(places, {query})[0];
  assert.equal(first('Supermarkt')?.category, 'Lebensmittel');
  assert.equal(first('Bäcker')?.category, 'Bäckereien & Cafés');
  assert.equal(first('Kinderarzt')?.category, 'Kinderärzte');
  assert.equal(first('Tankstelle')?.category, 'Tankstellen');
  assert.equal(first('Laub')?.title, 'Gartenabfallannahme Marienstraße');
  // Category words add to the entry's own aliases instead of replacing them.
  const lohmann = places.find(x => x.title === 'Reisebüro Lohmann');
  assert.match(lohmann.aliases, /Urlaub/);
});

test('all officially listed Verl pharmacies stay discoverable without duplicate or fallback hours', () => {
 const expected = new Map([
  ['baeren-apotheke-verl', ['Gütersloher Straße 35, 33415 Verl', 'https://www.baeren-apotheke-verl.de/', 'tel:05246702828']],
  ['fuerst-wenzel-apotheke', ['Paderborner Straße 442, 33415 Verl-Kaunitz', 'https://www.fuerst-wenzel-apotheke.de/kontakt/', 'tel:052461617']],
  ['markt-apotheke-verl', ['Bahnhofstraße 8, 33415 Verl', 'https://markt-apotheke-verl.de/', 'tel:05246936388']],
 ]);
 const filter=data=>findDirectoryPlaces(openingDirectory(data),{group:'Apotheken'});
 for(const data of [{},store['opening-hours']]){
  const rows=filter(data);
  assert.equal(rows.length,expected.size);
  assert.deepEqual(new Map(rows.map(x=>[x.id,[x.address,x.sourceURL,x.callHref]])),expected);
  for(const [query,id] of [['Bären-Apotheke','baeren-apotheke-verl'],['Fürst-Wenzel-Apotheke','fuerst-wenzel-apotheke'],['Markt-Apotheke','markt-apotheke-verl']]){
   assert.ok(searchApp(query,{openingHours:data}).some(x=>x.id===id),query);
  }
 }
 for(const id of ['baeren-apotheke-verl','fuerst-wenzel-apotheke']){
  assert.equal(filter({}).find(x=>x.id===id).week,undefined);
  assert.equal(filter(store['opening-hours']).find(x=>x.id===id).week.length,7);
 }
 for(const code of ['ru','en','tr','ar']){
  const ui=JSON.parse(fs.readFileSync(new URL('../ui-'+code+'.json',import.meta.url)));
  assert.ok(ui.Apotheken&&ui['Apotheken in Verl'],code);
 }
});
