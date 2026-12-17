import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {publicArticles,publicPoliceRows,publicLive,CITY_TOPIC_LIMIT} from '../public-data-policy.mjs';
const date='2026-12-03', now=Date.parse(date);
const sample={id:'news1',title:'Konzert in Verl',source:'Die Glocke',sourceURL:'https://example.com/a',publishedAt:date,paragraphs:['Fremder Absatz'],image:'https://example.com/image.jpg'};
test('Press reports are source links, not republications',()=>{
 const [safe]=publicArticles([sample]);assert.equal(safe.kind,'source-link');assert(!('image' in safe));assert(!safe.paragraphs.includes('Fremder Absatz'));
 assert.deepEqual(publicArticles([{...sample,title:'Vermisste Person'}]),[]);
});
test('Police data only short-lived neutral source links without identification',()=>{
 const base={sourceURL:'https://www.presseportal.de/blaulicht/pm/23127/42',publishedAt:date};
 const [safe]=publicPoliceRows([{...base,title:'Einbruch in Verl, Zeugen gesucht',paragraphs:['private']}],now);
 assert.deepEqual(safe.paragraphs,[]);assert.equal(safe.title,'Einbruch in Verl');assert.equal(publicPoliceRows([safe],now).length,1);
 assert.deepEqual(publicPoliceRows([{...base,title:'Öffentlichkeitsfahndung: Vermisste 68-Jährige'}],now),[]);
 assert.deepEqual(publicPoliceRows([{...base,title:'Einbruch',publishedAt:'2026-11-01'}],now),[]);
});
test('Release data omits full directories, history photos, and unlicensed news images',()=>{
 const raw=JSON.parse(fs.readFileSync(new URL('../live.json',import.meta.url)));
 const d=publicLive(raw,now);
 assert.deepEqual(d.waste,[]);assert.deepEqual(d.streets,[]);assert.deepEqual(d.history,[]);
 assert(d.citySearch.topics.length<=CITY_TOPIC_LIMIT&&CITY_TOPIC_LIMIT<=140);assert(d.sports.standings.every(r=>r.team==='SC Verl'));
 const rows=JSON.parse(fs.readFileSync(new URL('../articles.json',import.meta.url)));
 assert.deepEqual(publicArticles(rows),rows);
});

test('identical repost of the Chromstraße release is filtered without merging unrelated generic titles',()=>{
 const make=(id)=>({title:'Einbruch in Verl',sourceURL:'https://www.presseportal.de/blaulicht/pm/23127/'+id,publishedAt:'2026-11-23'});
 assert.deepEqual(publicPoliceRows([make(6396420),make(6396422),make(6397000)],Date.parse('2026-12-04')).map(x=>x.id),['police-6396422','police-6397000']);
});

test('Abfuhrdaten: ohne Zustimmung der Stadt keine abfall.json; aufbereitete Daten sind vollständig und geprüft',async()=>{
 const {WASTE_DIRECTORY_PUBLIC,publicWaste}=await import('../public-data-policy.mjs');
 const {existsSync}=await import('node:fs');
 assert.ok(WASTE_DIRECTORY_PUBLIC||!existsSync(new URL('../abfall.json',import.meta.url)),'abfall.json liegt im Repository, obwohl die Veröffentlichung abgeschaltet ist');
 const streets=Array.from({length:320},(_,i)=>({name:'Testweg '+i,district:1+i%5}));streets.push({...streets[0]});
 const dates=[];for(let d=1;d<=5;d++)for(let k=0;k<6;k++)dates.push({date:`2026-12-${String(10+k*3).padStart(2,'0')}`,district:d,type:['Restmüll','Bio','Papier','Gelbe Tonne'][k%4],extra:false});
 dates.push({date:'2026-12-22',district:1,type:'Restmüll',extra:true},{date:'2026-12-22',district:1,type:'Restmüll',extra:false},{date:'2026-12-23',district:2,type:'Sperrmüll',extra:false});
 const out=publicWaste(streets,dates,{now:Date.parse('2026-12-16T10:00:00Z'),sourceURL:'https://www.verl.de/a',streetsURL:'https://www.verl.de/b'});
 assert.equal(out.streets.length,320,'doppelte Zeilen zusammengefasst');
 assert.ok(out.dates.every(x=>x.date>='2026-12-16'),'vergangene Termine fallen weg');
 assert.ok(out.dates.some(x=>x.type==='Biotonne')&&out.dates.some(x=>x.type==='Papiertonne'));
 assert.ok(!out.dates.some(x=>x.type==='Sperrmüll'));
 assert.equal(out.dates.filter(x=>x.date==='2026-12-22'&&x.district===1).length,1);
 assert.equal(out.dates.find(x=>x.date==='2026-12-22'&&x.district===1).extra,false,'reguläre Leerung geht vor Zusatzleerung');
 assert.throws(()=>publicWaste(streets.slice(0,100),dates),/unvollständig/);
});
