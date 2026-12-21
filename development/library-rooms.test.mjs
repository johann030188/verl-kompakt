import test from 'node:test';
import assert from 'node:assert/strict';
import {attachLibraryRoomHours} from '../opening-hours-source.mjs';

const rooms=()=>({id:'besprechungsraeume-bibliothek-verl',status:'ok',notes:[]});
const library=extra=>({id:'bibliothek-verl',week:[[['11:00','18:00']],null,null,null,null,[['10:00','14:00']],null],openLibraryWeek:[null,null,[['08:00','20:00']],null,null,null,null],...extra});

test('Besprechungsräume: Regelzeiten der Bibliothek stehen in den Hinweisen',()=>{
 const [r]=attachLibraryRoomHours([rooms(),library({status:'ok',checkedAt:'2026-12-21T13:02:09Z'})]);
 assert.match(r.notes.join(' '),/ohne Ausweis \(Servicezeiten\): Mo 11:00–18:00; Sa 10:00–14:00 Uhr/);
 assert.match(r.notes.join(' '),/mit Open-Library-Ausweis: Mi 08:00–20:00 Uhr/);
});
test('Besprechungsräume: ein einzelner gescheiterter Abruf der Bibliotheksseite entfernt die bestätigten Regelzeiten nicht',()=>{
 const [r]=attachLibraryRoomHours([rooms(),library({status:'error',checkedAt:'2026-12-21T13:02:09Z',error:'fetch failed'})]);
 assert.match(r.notes.join(' '),/Sa 10:00–14:00/);
});
test('Besprechungsräume: ohne je bestätigten Bibliotheksstand keine Regelzeiten',()=>{
 const [r]=attachLibraryRoomHours([rooms(),library({status:'error',error:'fetch failed'})]);
 assert.deepEqual(r.notes,['Freie Termine und abweichende Zeiten stehen im offiziellen Buchungskalender.']);
});
