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
