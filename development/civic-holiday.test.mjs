import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCivicHoliday} from '../opening-hours-source.mjs';
import {openingState,hoursForDate} from './local-guide-utils.mjs';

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
