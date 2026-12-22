import test from 'node:test';
import assert from 'node:assert/strict';
import {soonNotices,weekendEvents} from './home-soon.mjs';

const place=(id,specialHours,week=Array.from({length:7},()=>[['08:00','12:00']]))=>({id,title:id,week,specialHours});
const closed=(...dates)=>dates.map(date=>({date,ranges:[]}));
const holidays=['2026-12-24','2026-12-25','2026-12-26'];
const data={openingHours:{items:[place('rathaus-verl',closed(...holidays)),place('buergerservice-verl',closed(...holidays)),place('wertstoffhof-verl',[{date:'2027-01-06',ranges:[['14:00','18:00']]}])]},
 poolIndoor:{closures:[{from:'2026-12-23',to:'2027-01-06'}]},
 events:[{title:'Wochenmarkt',date:'2026-12-29',time:'09:00'},{title:'Wochenmarkt',date:'2027-01-08'},{title:'Antikmarkt',date:'2027-01-09',time:'10:00'}],
 eventTips:{items:[{title:'Spielzeugmarkt',dates:[{date:'2026-12-27',time:'11:00'}]}]}};

test('published closures and extra openings of the next days are listed by date; twins are merged',()=>{
 const rows=soonNotices(data,'2026-12-22');
 assert.deepEqual(rows.map(r=>r.label),['Hallenbad','Rathaus und Bürgerbüro','Wochenmarkt','Wertstoffhof']);
 assert.deepEqual(rows[1].entries,[{from:'2026-12-24',to:'2026-12-26',ranges:[]}]);
 assert.deepEqual(rows[2].entries.map(e=>e.from),['2026-12-29']);
 assert.deepEqual(soonNotices(data,'2027-02-01'),[]);
});

test('weekend events: the coming weekend, else the next one with events',()=>{
 assert.deepEqual(weekendEvents(data,'2026-12-22').events.map(e=>e.title),['Spielzeugmarkt']);
 const later=weekendEvents(data,'2026-12-28');
 assert.equal(later.later,true);
 assert.deepEqual(later.events.map(e=>e.title),['Antikmarkt']);
 assert.equal(weekendEvents({},'2026-12-22'),null);
});
