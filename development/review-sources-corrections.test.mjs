import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {openingDirectory} from './opening-directory.mjs';
import {hoursForDate,openingState,formatHourRanges} from './local-guide-utils.mjs';
import {currentOffer} from './family-utils.mjs';
const read=name=>JSON.parse(readFileSync(new URL('../'+name+'.json',import.meta.url)));
const rows=openingDirectory(read('opening-hours'),read('restaurants'));
const byId=id=>rows.find(x=>x.id===id);
test('Kampwirth: the posted restaurant closure covers Dec 23 through Jan 3 inclusive',()=>{
 const restaurant=byId('kampwirth-verl');
 for(const day of ['2026-12-23','2026-12-24','2026-12-25','2026-12-26','2026-12-27','2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']){
  assert.deepEqual(hoursForDate(restaurant,day),[],day);
  assert.equal(openingState(restaurant,new Date(day+'T18:00:00Z')).label,'Laut veröffentlichtem Sonderplan geschlossen',day);
 }
 assert.equal(hoursForDate(restaurant,'2026-12-22'),null);
 assert.deepEqual(hoursForDate(restaurant,'2027-01-06'),[['17:00',null]]);
 assert.match(restaurant.notes[0],/Weihnachtsferien im Restaurant/);
});
test('confirmed opening starts stay distinct from unknown entire days and confirmed closures',()=>{
 const koch=byId('kochwerk-verl'), ford=byId('fordkorts-kaunitz');
 assert.deepEqual(hoursForDate(koch,'2026-12-08'),[['18:00',null]]);
 assert.deepEqual(hoursForDate(koch,'2026-12-13'),[]);
 assert.deepEqual(hoursForDate(ford,'2026-12-09'),[['17:00',null]]);
 assert.deepEqual(hoursForDate(ford,'2026-12-08'),[]);
 const active=openingState(ford,new Date('2026-12-09T22:00:00Z'));
 assert.equal(active.label,'Öffnungsbeginn bestätigt · Schlusszeit unbekannt');
 assert.notEqual(active.next?.date,'2026-12-09');
 assert.equal(formatHourRanges(active.ranges),'ab 17:00 (Schlusszeit unbekannt)');
 assert.equal(formatHourRanges(active.ranges,'ru-RU'),'с 17:00 (время закрытия не указано)');
 assert.equal(formatHourRanges([]),'Geschlossen');
 assert.equal(formatHourRanges(null),'Nicht bestätigt');
 assert.equal(formatHourRanges([['10:00','13:00']]),'10:00–13:00');
 const laterSameDay=openingState(ford,new Date('2026-12-09T10:00:00Z'));
 assert.deepEqual(laterSameDay.next,{date:'2026-12-09',from:'17:00',to:null});
 assert.equal(hoursForDate(byId('proarbeit-secondhand-verl'),'2026-12-14'),null);
});
test('official Handball replacement source and official emergency links are separate',()=>{
 const article=read('articles').find(x=>x.id==='tv-verl-handball-havixbeck-nachholtermin-20261129');
 assert.equal(article.sourceURL,'https://havixbeck-handball.de/19-20-12/');
 const help=read('family-guide').help;
 const dentist=help.find(x=>x.id==='zahnaerztlicher-notdienst');
 assert.equal(dentist.status,'ok');
 assert.equal(dentist.sourceURL,'https://www.zahnaerzte-wl.de/notdienstsuche');
 assert.doesNotMatch(dentist.caution,/technisch eingeschränkt/);
 assert.equal(help.find(x=>x.id==='notruf-112').sourceURL,'https://www.verl.de/service/hilfe-im-notfall/notfallnummern.html');
 assert.match(help.find(x=>x.id==='aerztlicher-bereitschaftsdienst').sourceURL,/116117/);
});
test('Droste-Haus past single sessions already age out and registration copy does not promise a place',()=>{
 for(const offers of [read('droste-program').offers,read('live').droste.offers]){
  for(const id of ['droste-921','droste-906']){
   assert.equal(currentOffer(offers.find(x=>x.id===id),'2026-12-08'),false);
  }
  for(const id of ['j012-backkurs','f070-bunt-gesund','f103-waldzeit','j006-collagen']){
   const offer=offers.find(x=>x.id==='droste-2027-271-'+id);
   assert.match(offer.note,/seit dem 1\. Dezember 2026 geöffnet/);
   assert.match(offer.note,/Freie Plätze sind nicht bestätigt/);
   assert.equal(offer.bookingStatus,'provider-check');
  }
 }
});
