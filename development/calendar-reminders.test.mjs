import test from 'node:test';
import assert from 'node:assert/strict';
import {eventReminderAt,eventICS,googleEventURL,upcomingCalendarDates} from './event-tools.mjs';
test('Reminder uses 18:00 Berlin on previous calendar day across both DST transitions',()=>{
 const now=new Date('2026-01-01T00:00:00Z');
 assert.equal(eventReminderAt('2026-03-29',now),'20260328T170000Z');
 assert.equal(eventReminderAt('2026-03-30',now),'20260329T160000Z');
 assert.equal(eventReminderAt('2026-10-25',now),'20261024T160000Z');
 assert.equal(eventReminderAt('2026-10-26',now),'20261025T170000Z');
 assert.equal(eventReminderAt('2026-12-05',new Date('2026-12-04T17:01:00Z')),null);
});
test('File carries independent alarms for timed and all-day future dates, no repeat for past alarm',()=>{
 const now=new Date('2026-12-03T19:00:00Z');
 const ics=eventICS([{title:'Schon heute',date:'2026-12-03'}, {title:'Markt',date:'2026-12-05'}, {title:'Konzert',date:'2026-12-07',time:'19:30',endTime:'21:30'}],now);
 assert.equal(ics.match(/BEGIN:VALARM/g).length,2);
 assert.match(ics,/DTSTART;VALUE=DATE:20261205/);assert.match(ics,/TRIGGER;VALUE=DATE-TIME:20261204T170000Z/);
 assert.match(ics,/DTSTART;TZID=Europe\/Berlin:20261207T193000/);assert.match(ics,/TRIGGER;VALUE=DATE-TIME:20261206T170000Z/);
});
test('Google event link is a user-selected template with no false automatic reminder',()=>{
 const now=new Date('2026-12-03T19:00:00Z');
 const e={title:'Weihnachtsmarkt & Musik',dates:[{date:'2026-12-01'},{date:'2026-12-06',time:'11:00',endTime:'12:00'}],location:'Verl'};
 assert.equal(upcomingCalendarDates(e,now).length,1);
 const u=new URL(googleEventURL(e,now));
 assert.equal(u.origin,'https://calendar.google.com');assert.equal(u.searchParams.get('action'),'TEMPLATE');
 assert.equal(u.searchParams.get('dates'),'20261206T110000/20261206T120000');assert.equal(u.searchParams.get('ctz'),'Europe/Berlin');
 assert.equal(u.searchParams.get('text'),e.title);assert.equal(u.searchParams.has('reminder'),false);
 assert.equal(new URL(googleEventURL({title:'Markt',date:'2026-12-31'},now)).searchParams.get('dates'),'20261231/20270101');
});
test('Custom days and time use Berlin local wall time, including midnight and DST',()=>{
 const now=new Date('2026-03-01T22:00:00Z');
 assert.equal(eventReminderAt('2026-04-01',now,{mode:'days',days:2,time:'19:45'}),'20260330T174500Z');
 assert.equal(eventReminderAt('2026-03-30',now,{mode:'days',days:1,time:'00:15'}),'20260328T231500Z');
 assert.equal(eventReminderAt('2026-03-30',now,{mode:'days',days:1,time:'02:15'}),null);
 assert.equal(eventReminderAt('2026-04-01',now,{mode:'days',days:0,time:'19:45'}),null);
});
test('Same-day reminders use timed events only and disappear if elapsed; no-reminder opt-out',()=>{
 const market={title:'Wochenmarkt',date:'2026-12-04',time:'09:00'};
 const bin={title:'Restmüll',date:'2026-12-08'};
 const now=new Date('2026-12-04T06:00:00Z');
 const choice={mode:'minutes',minutes:30};
 assert.match(eventICS([market],now,choice),/TRIGGER;VALUE=DATE-TIME:20261204T073000Z/);
 assert.doesNotMatch(eventICS([market],new Date('2026-12-04T07:45:00Z'),choice),/VALARM/);
 assert.doesNotMatch(eventICS([bin],now,choice),/VALARM/);
 assert.doesNotMatch(eventICS([market,bin],now,{mode:'none'}),/VALARM/);
 assert.match(eventICS([bin],now,{mode:'days',days:2,time:'20:15'}),/TRIGGER;VALUE=DATE-TIME:20261206T191500Z/);
});

test('Next-pickup and all-pickup downloads keep two types on the same day as separate all-day entries',()=>{
 const now=new Date('2026-12-03T08:00:00Z');
 const pickups=[
  {id:'mull-rest-2026-12-08',title:'Restmüll rausstellen',date:'2026-12-08'},
  {id:'mull-gelb-2026-12-08',title:'Gelbe Tonne rausstellen',date:'2026-12-08'},
  {id:'mull-altpapier-2026-12-10',title:'Papiertonne rausstellen',date:'2026-12-10'},
 ];
 const reminder={mode:'days',days:2,time:'08:30'};
 const next=eventICS(pickups.slice(0,2),now,reminder);
 assert.equal(next.match(/BEGIN:VEVENT/g)?.length,2);
 assert.equal(next.match(/DTSTART;VALUE=DATE:20261208\r\n/g)?.length,2);
 assert.equal(next.match(/TRIGGER;VALUE=DATE-TIME:20261206T073000Z\r\n/g)?.length,2);
 assert.match(next,/SUMMARY:Restmüll rausstellen/);
 assert.match(next,/SUMMARY:Gelbe Tonne rausstellen/);
 const all=eventICS(pickups,now,reminder);
 assert.equal(all.match(/BEGIN:VEVENT/g)?.length,3);
 assert.match(all,/DTSTART;VALUE=DATE:20261210\r\n/);
 assert.match(all,/TRIGGER;VALUE=DATE-TIME:20261208T073000Z\r\n/);
});
