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
