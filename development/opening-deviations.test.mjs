import test from 'node:test';
import assert from 'node:assert/strict';
import {holiday,holidayName,upcomingDeviations,openingState,formatHourRanges} from './local-guide-utils.mjs';

const week=[[['08:00','18:00']],[['08:00','18:00']],[['08:00','18:00']],[['08:00','18:00']],[['08:00','18:00']],[['08:00','13:00']],[]];
const place=(extra={})=>({id:'testladen',title:'Testladen',week,checkedAt:'2026-12-17T08:00:00Z',status:'ok',...extra});

test('Feiertage in NRW samt Heiligabend und Silvester haben Namen; Heiligabend und Silvester gelten nicht als Feiertag',()=>{
 assert.equal(holidayName('2026-12-24'),'Heiligabend');assert.equal(holiday('2026-12-24'),false);
 assert.equal(holidayName('2026-12-25'),'1. Weihnachtstag');assert.equal(holiday('2026-12-25'),true);
 assert.equal(holidayName('2027-03-26'),'Karfreitag');
 assert.equal(holidayName('2027-03-29'),'Ostermontag');
 assert.equal(holidayName('2027-05-06'),'Christi Himmelfahrt');
 assert.equal(holidayName('2027-05-17'),'Pfingstmontag');
 assert.equal(holidayName('2027-05-27'),'Fronleichnam');
 assert.equal(holidayName('2026-12-23'),'');assert.equal(holiday('2026-12-23'),false);
});

test('Ohne Angabe des Anbieters bleiben Feiertage „nicht bestätigt“, nichts wird geraten',()=>{
 const rows=upcomingDeviations(place(),'2026-12-17');
 assert.deepEqual(rows.map(r=>[r.date,r.to,r.name,r.unconfirmed]),[
  ['2026-12-24','2026-12-26','',true],
  ['2026-12-31','2027-01-01','',true],
 ]);
 assert.ok(rows.every(r=>r.ranges===null));
});

test('Veröffentlichte Sonderzeiten und Schließtage stehen auf der Karte, Schließzeiten werden zusammengefasst',()=>{
 const specialHours=[{date:'2026-12-24',ranges:[['08:00','12:00']]},...['2026-12-25','2026-12-26','2026-12-27','2026-12-28','2026-12-29'].map(date=>({date,ranges:[]})),{date:'2027-01-08',ranges:[['08:00','18:00']]}];
 const rows=upcomingDeviations(place({specialHours}),'2026-12-17');
 assert.deepEqual(rows[0],{date:'2026-12-24',to:'2026-12-24',ranges:[['08:00','12:00']],name:'Heiligabend',kind:'special',unconfirmed:false});
 assert.deepEqual([rows[1].date,rows[1].to,rows[1].ranges],['2026-12-25','2026-12-29',[]],'auch der regulär geschlossene Sonntag gehört zur Schließzeit');
 assert.ok(!rows.some(r=>r.date==='2027-01-08'),'Sonderzeit gleich Wochenplan ist keine Abweichung');
 assert.ok(rows.some(r=>r.date==='2026-12-31'&&r.unconfirmed),'Silvester ohne Angabe bleibt unbestätigt');
});

test('Veröffentlichte Schließung bleibt als Schließung sichtbar; nur kommende Tage',()=>{
 const specialHours=[{date:'2026-12-10',ranges:[]},{date:'2026-12-22',ranges:[],reason:'published-closure'},{date:'2026-12-23',ranges:[],reason:'published-closure'}];
 const rows=upcomingDeviations(place({specialHours}),'2026-12-17');
 assert.deepEqual([rows[0].date,rows[0].to,rows[0].kind],['2026-12-22','2026-12-23','closure']);
 assert.ok(!rows.some(r=>r.date==='2026-12-10'));
});

test('Kein „jetzt geöffnet“ bei unbestätigten, veralteten oder geänderten Zeiten',()=>{
 const at=new Date('2026-12-17T10:00:00Z');
 assert.equal(openingState(place(),at).label,'Laut Wochenplan jetzt geöffnet');
 for(const item of [place({checkedAt:'2026-12-10T08:00:00Z'}),place({status:'error'}),place({status:'changed'}),place({checkedAt:undefined})])
  assert.equal(openingState(item,at).label,'Aktuellen Stand bitte prüfen');
 assert.equal(openingState(place({checkedAt:'2026-12-24T08:00:00Z'}),new Date('2026-12-24T10:00:00Z')).label,'Sonderzeiten oder Öffnung nicht bestätigt','Heiligabend ohne Angabe');
 assert.equal(openingState(place({checkedAt:'2026-12-25T08:00:00Z'}),new Date('2026-12-25T10:00:00Z')).label,'Sonderzeiten oder Öffnung nicht bestätigt','Feiertag ohne Angabe');
});

test('Uhrzeiten bleiben in arabischer Schrift richtig herum (08:00–18:00, nicht 18:00–08:00)', () => {
 assert.equal(formatHourRanges([['08:00','18:00'],['14:00','18:00']],'ar-u-nu-latn'),'\u206608:00–\u206018:00\u2069 · \u206614:00–\u206018:00\u2069');
 assert.equal(formatHourRanges([['08:00','18:00']],'de-DE'),'08:00–18:00');
 assert.equal(formatHourRanges([['08:00','18:00']],'ru-RU'),'08:00–18:00');
});
