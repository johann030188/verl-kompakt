import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DIRECTORY_GROUPS,DIRECTORY_SECTIONS,openingDirectory,findDirectoryPlaces} from './opening-directory.mjs';
import {hoursForDate} from './local-guide-utils.mjs';
const read=n=>JSON.parse(readFileSync(new URL('../'+n+'.json',import.meta.url)));
const all=openingDirectory(read('opening-hours'),read('restaurants'));
const get=id=>all.find(x=>x.id===id);
test('requested trade and medical groups are navigable and backed by records',()=>{
 for(const category of ['Hausarztpraxen','Orthopädie','Hautarztpraxen','Optiker','Hörakustik','Rechtsanwälte & Notare','Friseure','Tankstellen','Post & Paket','Elektro & Technik','Möbel & Wohnen','Apotheken','Bäckereien & Cafés','Bekleidung','Versicherungen','Banken']) {
  assert.ok(DIRECTORY_SECTIONS.some(s=>s.groups.includes(category)),category);
  assert.ok(findDirectoryPlaces(all,{group:category}).length>0,category);
 }
 for(const i of all){assert.ok(DIRECTORY_GROUPS.includes(i.category),i.category);assert.equal(new URL(i.sourceURL).protocol,'https:');}
});
test('local spelling and provider synonyms resolve the requested entries',()=>{
 for(const [query,id] of [['kleinemas','kleinemas-mode'],['Kleinemas','kleinemas-werksverkauf'],['tiga markt','tiega-verl'],['Combi','combi-verl'],['Elektro Beckhoff','elektro-beckhoff-verl'],['Möbel Beckhoff','moebel-beckhoff-verl'],['Schumacher','schumacher-cafe-verl'],['Hautarzt','dermar-verl']]){
  assert.ok(findDirectoryPlaces(all,{query}).some(i=>i.id===id),query);
 }
});
test('confirmed hours, shedules and unknowns stay distinct',()=>{
 assert.deepEqual(hoursForDate(get('kleinemas-mode'),'2026-12-05'),[['09:00','14:00']]);
 assert.equal(hoursForDate(get('dermar-verl'),'2026-12-04'),null);
 assert.equal(get('dermar-verl').hoursKind,'practice');
 assert.equal(hoursForDate(get('combi-verl'),'2026-12-04'),null);
 assert.deepEqual(hoursForDate(get('q1-bornholte'),'2026-12-25'),[['07:00','19:00']]);
 assert.deepEqual(hoursForDate(get('volksbank-kaunitz'),'2026-12-04'),[]);
 assert.ok(get('la-luna-verl').availabilityLabel.includes('Winterpause'));
 for(const i of all.filter(x=>x.week)) assert.equal(i.week.length,7,i.title);
});
test('contact details are tied to the correct listings and the new filters work',()=>{
 const rent=findDirectoryPlaces(all,{group:'Räume & Säle mieten'});
 assert.equal(rent.length,8);
 assert.equal(get('huehnerstall').contact.email,'info@huehnerstall-bornholte.de');
 assert.ok(get('huehnerstall').notes[0].includes('Vereinsmitglieder'));
 assert.ok(get('ostwestfalenhalle').contact.formURL.endsWith('ostwestfalenhalle-kontaktformular.html'));
 assert.equal(findDirectoryPlaces(all,{group:'Friseure'}).length,10);
 assert.equal(get('proarbeit-secondhand-verl').category,'Secondhand & Schnäppchen');
 assert.equal(get('proarbeit-secondhand-verl').contact.phone,'05246 7029715');
 assert.equal(get('lvm-bischoff-verl').contact.email,'bischoff@agentur.lvm.de');
 assert.equal(get('lvm-brockbals-kaunitz').contact.phone,'05246 932596');
 assert.equal(get('super-schnaeppchen-verl').week,undefined);
 assert.ok(get('super-schnaeppchen-verl').availabilityLabel.includes('nicht bestätigt'));
 assert.ok(findDirectoryPlaces(all,{query:'Saal mieten'}).some(x=>x.id==='haus-ohlmeyer-feiern'));
 assert.ok(all.filter(x=>x.contact).length>=75);
 for(const x of all.filter(x=>x.contact)){
   const {phone,email,sourceURL,formURL}=x.contact;
   assert.ok(phone||email||formURL,x.id);
   if(phone)assert.match(phone,/^\+?[0-9][0-9 -]{5,23}$/);
   if(email)assert.match(email,/^[\w.+-]+@[\w.-]+\.[a-z]+$/i);
   assert.equal(new URL(sourceURL).protocol,'https:');
   if(formURL)assert.equal(new URL(formURL).protocol,'https:');
 }
});
