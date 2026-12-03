import test from 'node:test';
import assert from 'node:assert/strict';
import {PACK_FORMAT,parsePrivateWaste,futureWaste,normalizeStreet} from './private-waste.mjs';
const sample=()=>({format:PACK_FORMAT,data:{checkedAt:'2026-12-03T19:00:00Z',through:'2027-12-31',streets:[{id:1,name:'Teststraße',district:4},{id:2,name:'Musterweg',district:2}],dates:[{date:'2026-12-08',district:4,type:'Restmüll',extra:true},{date:'2026-12-15',district:4,type:'Gelbe Tonne',extra:false},{date:'2026-12-09',district:2,type:'Biotonne',extra:false}]}});
test('File keeps local street and bin pairings scoped to selected district and rhythm',()=>{
 const d=parsePrivateWaste(JSON.stringify(sample()));
 assert.equal(normalizeStreet('Teststraße'),'teststrasse');
 assert.deepEqual(futureWaste(d,'1','2','2026-12-03').map(x=>x.type),['Restmüll','Gelbe Tonne']);
 assert.deepEqual(futureWaste(d,'1','4','2026-12-03').map(x=>x.type),['Gelbe Tonne']);
 assert.deepEqual(futureWaste(d,'2',2,'2026-12-03').map(x=>x.type),['Biotonne']);
 assert.deepEqual(futureWaste(d,'1',2,'2026-12-16'),[]);
});
test('Rejects unknown formats, duplicate ids, invalid dates and missing district',()=>{
 assert.throws(()=>parsePrivateWaste('{}'));
 const d=sample();d.data.streets[1].district=3;
 assert.throws(()=>parsePrivateWaste(JSON.stringify(d)));
 const e=sample();e.data.dates[1].date='2026-02-31';assert.throws(()=>parsePrivateWaste(JSON.stringify(e)));
 const f=sample();f.data.streets[1].id=1;assert.throws(()=>parsePrivateWaste(JSON.stringify(f)));
});
