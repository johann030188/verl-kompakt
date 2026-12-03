import test from 'node:test';
import assert from 'node:assert/strict';
import {readWasteCalendar} from './waste-local.mjs';
function make(...events){return 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'+events.map(e=>'BEGIN:VEVENT\r\n'+e.join('\r\n')+'\r\nEND:VEVENT\r\n').join('')+'END:VCALENDAR\r\n';}
test('Only selected district, chronological sorting, no duplicate pickup',()=>{
 const file=make(
 ['SUMMARY:Gelbe Tonne','DTSTART;VALUE=DATE:20261210','LOCATION:Abfuhrbezirk 4'],
 ['SUMMARY:Restmüll Zusatz','DTSTART:20261208T060000','LOCATION:Abfuhrbezirk 4'],
 ['SUMMARY:Restmüll','DTSTART;VALUE=DATE:20261208','LOCATION:Abfuhrbezirk 4'],
 ['SUMMARY:Papier','DTSTART;VALUE=DATE:20261209','LOCATION:Abfuhrbezirk 1']);
 assert.deepEqual(readWasteCalendar(file,4),[{date:'2026-12-08',type:'Restmüll',extra:false},{date:'2026-12-10',type:'Gelbe Tonne',extra:false}]);
 assert.throws(()=>readWasteCalendar(file,3),/ausgewählten Bezirk/);
});
test('Rejects malformed/cancelled events and ignores alarm fields',()=>{
 const invalid=make(['SUMMARY:Gelbe Tonne','DTSTART:20260230','LOCATION:Bezirk 4'],['SUMMARY:Papiertonne','DTSTART:20261207','STATUS:CANCELLED']);
 assert.throws(()=>readWasteCalendar(invalid,4),/keine passenden/);
 const file=make(['SUMMARY:Gelbe To',' nne','DTSTART:20261207','BEGIN:VALARM','SUMMARY:nicht verwenden','END:VALARM','LOCATION:Bezirk 4']);
 assert.equal(readWasteCalendar(file,4)[0].type,'Gelbe Tonne');
 assert.throws(()=>readWasteCalendar('<html/>',4),/gültige/);
});
