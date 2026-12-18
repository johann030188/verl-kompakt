import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {publicArticles} from '../public-data-policy.mjs';

const read=name=>JSON.parse(fs.readFileSync(new URL('../'+name+'.json',import.meta.url),'utf8'));
const editorial=read('news-editorial').items;

test('Kurzinfos: eigene, kurze Sätze zu vorhandenen Meldungen, ohne Kontaktdaten',()=>{
 const ids=new Set(read('articles').map(a=>a.id));
 assert.ok(Object.keys(editorial).length>=30);
 for(const [id,e] of Object.entries(editorial)){
  assert.ok(ids.has(id),'Meldung fehlt: '+id);
  assert.ok(e.summary.length<=330,'zu lang: '+id);
  assert.ok((e.summary.replace(/\b(St|Nr|z\. ?B|ca|bzw)\.|\b\d+\.(?= ?[A-Za-zÄÖÜäöü])/g,'').match(/[.!?](\s|$)/g)||[]).length<=2,'höchstens zwei Sätze: '+id);
  assert.doesNotMatch(JSON.stringify(e),/@|Tel\.|\b0\d{3,5}\s*\/\s*\d/,'keine Kontaktdaten: '+id);
  if(e.relevanceURL)assert.match(e.relevanceURL,/^https:\/\//);
 }
});

test('Kurzinfos: Kreismeldungen und Meldungen von außerhalb sagen, warum sie Verl betreffen',()=>{
 const rows=read('articles');
 const outside=rows.filter(a=>/^Kreis Gütersloh/.test(a.source)&&editorial[a.id]);
 assert.ok(outside.length>=5);
 for(const a of outside)assert.ok(a.relevance,'Warum für Verl fehlt: '+a.id);
 const guetersloh=rows.find(a=>a.id==='verkehr-guetersloh-verler-strasse-verlaengerung-20261201');
 assert.match(guetersloh.relevance,/Verl/);
 const fuehrerschein=rows.find(a=>a.id==='kreis-guetersloh-fahrerlaubnisstelle-eingeschraenkt-20261127');
 assert.equal(fuehrerschein.relevanceURL,'https://www.verl.de/serviceportal?ansicht=dienstleistung&eintrag=99');
 assert.equal(fuehrerschein.kind,'editorial-fact');
});

test('Kurzinfos: Platzhalter nur ohne eigene Kurzinfo, „Warum für Verl“ nur zusammen mit einer Kurzinfo',()=>{
 const base={title:'Test',source:'Kreis Gütersloh',sourceURL:'https://www.kreis-guetersloh.de/x',publishedAt:'2026-12-01',checkedAt:'2026-12-01T10:00:00Z',category:'Rathaus'};
 const [plain]=publicArticles([{...base,id:'ohne-kurzinfo'}]);
 assert.equal(plain.kind,'source-link');assert.equal(plain.relevance,undefined);
 const [own]=publicArticles([{...base,id:'kreis-guetersloh-schwerbehindertenangelegenheiten-erreichbarkeit-20261204'}]);
 assert.equal(own.kind,'editorial-fact');
 assert.equal(own.summary,editorial['kreis-guetersloh-schwerbehindertenangelegenheiten-erreichbarkeit-20261204'].summary);
 assert.match(own.relevance,/Kreis Gütersloh zuständig/);
});

test('Kurzinfos: Zahl im Titel zum Kreishaushalt folgt der Präsentation des Kreiskämmerers',()=>{
 const id='kreis-guetersloh-haushaltsentwurf-2027-verl-kreisumlage-2026-12-01';
 const base={id,title:'Alter Titel mit unbelegter Zahl',source:'Kreis Gütersloh',sourceURL:'https://www.kreis-guetersloh.de/x',publishedAt:'2026-12-01',checkedAt:'2026-12-01T10:00:00Z',category:'Rathaus'};
 const [row]=publicArticles([base]);
 assert.match(row.title,/rund 6,7 Millionen Euro mehr Kreisumlage für Verl/);
 assert.match(row.relevance,/34,5 Millionen Euro.*6,7 Millionen mehr als 2026/);
 assert.match(row.relevanceURL,/^https:\/\/www\.kreis-guetersloh\.de\/.*praesentation-kaemmerer\.pdf$/);
 const [other]=publicArticles([{...base,id:'ohne-titel-ersatz'}]);
 assert.equal(other.title,'Alter Titel mit unbelegter Zahl');
});
