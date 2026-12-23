import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCivicHoliday,parseYearEndWaste,parseCivicEmergency,refreshOpeningHours,YEAR_END_WASTE_URL} from '../opening-hours-source.mjs';
import {openingState,hoursForDate,upcomingDeviations} from './local-guide-utils.mjs';

const notice='<article><p>09.12.2026</p><p>Die Stadtverwaltung und der Bürgerservice bleiben vom 24. Dezember bis einschließlich 3. Januar geschlossen.</p><p>Es ist am Dienstag, 29. Dezember, von 9 bis 12 Uhr geöffnet. An diesem Vormittag werden allerdings ausschließlich Sterbefallanzeigen von Bestattern entgegengenommen.</p></article>';
test('the official civic closure overrides normal hours but not after 3 January',()=>{
 const specialHours=parseCivicHoliday(notice);
 assert.equal(specialHours.length,11);
 assert.equal(specialHours[0].date,'2026-12-24');
 assert.equal(specialHours.at(-1).date,'2027-01-03');
 const item={status:'ok',checkedAt:'2026-12-28T07:00:00Z',week:Array.from({length:7},()=>[['08:00','12:30']]),specialHours};
 const at=new Date('2026-12-28T09:00:00Z');
 assert.match(openingState(item,at).label,/Sonderplan geschlossen/);
 assert.deepEqual(hoursForDate({...item,id:'standesamt-verl'},'2026-12-29'),[]);
 assert.deepEqual(hoursForDate(item,'2027-01-04'),[['08:00','12:30']]);
 assert.throws(()=>parseCivicHoliday(notice.replace('ausschließlich','unter anderem')));
});

// Minimal factual excerpt of the revised official notice; no unrelated news/navigation.
const wasteNotice=(published='2026-12-22')=>`<time itemprop="datePublished" datetime="${published}">${published.slice(8)}.${published.slice(5,7)}.${published.slice(0,4)}</time>
<h1>Öffnungszeiten von Wertstoffhof und Gartenabfallannahme</h1><div itemprop="articleBody">
<p>Deshalb bleibt der Wertstoffhof am 26. Dezember geschlossen. Ab dem 2. Januar ist er wieder samstags von 8 bis 13 Uhr geöffnet. Hinweis für den 2. Januar: Es können an diesem Tag keine Sonderabfälle angenommen werden.</p>
<p>Am Mittwoch, 6. Januar, von 14 bis 18 Uhr. Bei diesem Sondertermin ist die Annahme auf Papier und Verpackungen beschränkt. Andere Abfälle können an diesem Nachmittag nicht angenommen werden.</p>
<p>Gartenabfallannahme bleibt am 25. Dezember (1. Weihnachtstag) und am 1. Januar (Neujahr) geschlossen.</p></div>`;
test('the revised year-end notice preserves closures and both dated acceptance restrictions',()=>{
 const found=parseYearEndWaste(wasteNotice());
 assert.deepEqual(found['wertstoffhof-verl'].specialHours,[
  {date:'2026-12-26',ranges:[]},
  {date:'2027-01-02',ranges:[['08:00','13:00']],note:'Keine Sonderabfälle.'},
  {date:'2027-01-06',ranges:[['14:00','18:00']],note:'Ausschließlich Papier und Verpackungen.'}
 ]);
 assert.deepEqual(found['gartenabfallannahme-marienstrasse'].specialHours.map(x=>x.date),['2026-12-25','2027-01-01']);
 for(const [from,to] of [['6. Januar','7. Januar'],['14 bis 18','15 bis 18'],['8 bis 13','9 bis 13'],['keine Sonderabfälle','auch Sonderabfälle'],['Annahme auf Papier und Verpackungen beschränkt','Annahme nicht beschränkt'],['Andere Abfälle können an diesem Nachmittag nicht angenommen werden.','Andere Abfälle werden angenommen.'],['26. Dezember geschlossen','26. Dezember geöffnet'],['25. Dezember','24. Dezember']])
  assert.throws(()=>parseYearEndWaste(wasteNotice().replace(from,to)),from);
});
test('year-end publication date accepts revisions in the same season, rejects missing, conflicting or unrelated dates',()=>{
 for(const published of ['2026-12-21','2026-12-22','2026-12-23','2027-01-02'])assert.ok(parseYearEndWaste(wasteNotice(published)));
 assert.ok(parseYearEndWaste(wasteNotice().replace('datetime="2026-12-22"','datetime="2026-12-22T10:00:00+01:00"')));
 for(const published of ['2025-12-22','2026-11-22','2027-12-22','2026-12-32'])assert.throws(()=>parseYearEndWaste(wasteNotice(published)),published);
 for(const page of [wasteNotice().replace('datetime="2026-12-22"',''),wasteNotice().replace('22.12.2026','21.12.2026'),'<time itemprop="datePublished" datetime="2026-12-22"></time>'+wasteNotice(),wasteNotice().replace('Öffnungszeiten von Wertstoffhof und Gartenabfallannahme','Andere Meldung'),wasteNotice().replace('itemprop="articleBody"','')])assert.throws(()=>parseYearEndWaste(page));
 assert.throws(()=>parseYearEndWaste(wasteNotice('2025-12-22')+'<aside>22.12.2026</aside>'));
 assert.throws(()=>parseYearEndWaste(wasteNotice().replace('keine Sonderabfälle','auch Sonderabfälle')+'<aside>Hinweis für den 2. Januar: an diesem Tag keine Sonderabfälle angenommen werden</aside>'));
});
test('restrictions remain visible for regular Saturday hours, today and next opening; they do not spill into other days',()=>{
 const item={id:'wertstoffhof-verl',status:'ok',checkedAt:'2026-12-22T08:00:00Z',week:[null,null,null,null,null,[['08:00','13:00']],null],...parseYearEndWaste(wasteNotice())['wertstoffhof-verl']};
 const rows=upcomingDeviations(item,'2026-12-22');
 assert.equal(rows.find(r=>r.date==='2027-01-02')?.note,'Keine Sonderabfälle.');
 assert.equal(rows.find(r=>r.date==='2027-01-06')?.note,'Ausschließlich Papier und Verpackungen.');
 assert.equal(openingState(item,new Date('2027-01-02T09:00:00+01:00')).note,'Keine Sonderabfälle.');
 assert.equal(openingState(item,new Date('2027-01-06T15:00:00+01:00')).note,'Ausschließlich Papier und Verpackungen.');
 assert.equal(openingState(item,new Date('2026-12-28T09:00:00+01:00')).next.note,'Keine Sonderabfälle.');
 assert.equal(openingState(item,new Date('2027-01-09T09:00:00+01:00')).note,'');
 assert.deepEqual(hoursForDate(item,'2027-01-09'),[['08:00','13:00']]);
 const nextDay={...item,specialHours:[...item.specialHours,{date:'2027-01-03',ranges:[['08:00','13:00']]}]};
 assert.equal(upcomingDeviations(nextDay,'2027-01-02')[0].to,'2027-01-02','keine Zusammenfassung mit einem Tag ohne Einschränkung');
});
test('refresh propagates the verified restrictions; changed content retains the last confirmed snapshot and timestamp',async t=>{
 t.mock.timers.enable({apis:['Date'],now:new Date('2026-12-22T12:00:00Z')});
 const previous={items:[{id:'wertstoffhof-verl',week:[null,null,null,null,null,[['08:00','13:00']],null],status:'ok',checkedAt:'2026-12-21T08:00:00Z',specialHours:[],notes:[]}]};
 const fetchText=async url=>{if(url===YEAR_END_WASTE_URL)return wasteNotice();throw Error('Reguläre Quelle im Test nicht verfügbar');};
 const refreshed=await refreshOpeningHours(previous,fetchText),item=refreshed.items.find(x=>x.id==='wertstoffhof-verl');
 assert.equal(item.extraSources[0].status,'ok');
 assert.equal(item.specialHours.find(x=>x.date==='2027-01-02').note,'Keine Sonderabfälle.');
 const snapshot=JSON.stringify(refreshed);
 const failed=await refreshOpeningHours(refreshed,async url=>{if(url===YEAR_END_WASTE_URL)return wasteNotice().replace('14 bis 18','15 bis 18');throw Error('Nicht verfügbar');});
 const extra=failed.items.find(x=>x.id==='wertstoffhof-verl').extraSources[0];
 assert.equal(extra.status,'error');assert.equal(extra.checkedAt,item.extraSources[0].checkedAt);
 assert.deepEqual(extra.specialHours,item.extraSources[0].specialHours);assert.deepEqual(extra.notes,item.extraSources[0].notes);
 assert.equal(JSON.stringify(refreshed),snapshot,'bestätigten Eingabestand nicht verändern');
});

test('emergency numbers are shown only when the city notice confirms all of them',()=>{
 const page='<p>05246 / 961-273 · 05246 / 67 87 · 05242 / 579-770 · 02588 / 930-165</p>';
 assert.equal(parseCivicEmergency(page).length,3);
 assert.deepEqual(parseCivicEmergency(page.replace('930-165','930-000')),[]);
});
