import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCivicHoliday,parseYearEndWaste,parseCivicEmergency} from '../opening-hours-source.mjs';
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

test('the year-end notice adds the extra opening and closed days, and fails on unclear text',()=>{
 const page='<article><p>21.12.2026</p><p>bleibt der Wertstoffhof am 26. Dezember geschlossen. Deshalb gibt es am Mittwoch, 6. Januar, von 14 bis 18 Uhr einen Termin. Die Annahme auf Papier und Verpackungen beschränkt. Die Annahme bleibt am 25. Dezember (1. Weihnachtstag) und am 1. Januar (Neujahr) geschlossen.</p></article>';
 const found=parseYearEndWaste(page);
 assert.deepEqual(found['wertstoffhof-verl'].specialHours.at(-1),{date:'2027-01-06',ranges:[['14:00','18:00']]});
 assert.deepEqual(found['gartenabfallannahme-marienstrasse'].specialHours.map(x=>x.date),['2026-12-25','2027-01-01']);
 assert.throws(()=>parseYearEndWaste(page.replace('6. Januar','7. Januar')));
});

test('emergency numbers are shown only when the city notice confirms all of them',()=>{
 const page='<p>05246 / 961-273 · 05246 / 67 87 · 05242 / 579-770 · 02588 / 930-165</p>';
 assert.equal(parseCivicEmergency(page).length,3);
 assert.deepEqual(parseCivicEmergency(page.replace('930-165','930-000')),[]);
});
