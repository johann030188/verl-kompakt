import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {historyGuide,historyLinkCheck} from './history-guide.mjs';
import {searchApp} from './app-search.mjs';

const guide=JSON.parse(fs.readFileSync(new URL('./history-guide.json',import.meta.url),'utf8'));
const read=name=>JSON.parse(fs.readFileSync(new URL('../'+name+'.json',import.meta.url),'utf8'));

test('Verl früher: drei belegte Stationen mit Ort und eigenem Text, nur offizielle https-Links, keine Personendaten',()=>{
 const g=historyGuide(guide);
 assert.equal(g.stations.length,3);
 for(const s of g.stations){assert.ok(s.year&&s.place&&s.text,'Station vollständig: '+s.id);assert.ok(s.text.length<=180,'kurzer eigener Text: '+s.id)}
 assert.equal(g.chronicleURL,'https://www.verl.de/stadt-zukunft/stadtportraet/stadtgeschichte.html');
 assert.ok(g.links.every(l=>l.url.startsWith('https://')&&l.source));
 // Historische Zeitungen führen direkt zur digitalisierten Glocke, nicht zur Startseite des Portals.
 const glocke=g.links.find(l=>l.id==='glocke');
 assert.equal(glocke.url,'https://zeitpunkt.nrw/ulbms/periodical/titleinfo/7040749');
 assert.equal(glocke.regional,true);
 assert.ok(!g.links.some(l=>/^https:\/\/zeitpunkt\.nrw\/?$/.test(l.url)));
 // Keine Kontaktdaten oder Namen von Mitarbeitenden aus den Quellseiten.
 const all=JSON.stringify(guide);
 assert.doesNotMatch(all,/@|\b0\d{3,5}\s*\/?\s*\d{3}|Tel\.|E-Mail/i);
 assert.match(guide.checkedAt,/^\d{4}-\d{2}-\d{2}$/);
});

test('Verl früher: unvollständige Stationen und Nicht-https-Links werden nicht angezeigt',()=>{
 const g=historyGuide({chronicle:{url:'http://example.org'},stations:[{id:'a',year:'1900',place:'Ort'},{id:'b',year:'1901',place:'Ort',text:'Satz.'}],links:[{id:'x',title:'X',url:'javascript:alert(1)'},{id:'y',title:'Y',url:'https://example.org/y'}]});
 assert.equal(g.chronicleURL,null);
 assert.deepEqual(g.stations.map(s=>s.id),['b']);
 assert.deepEqual(g.links.map(l=>l.id),['y']);
});

test('Verl früher: Prüfstand ehrlich – automatisch nur, wenn die tägliche Prüfung alle Links kennt',()=>{
 const g=historyGuide(guide),now=new Date('2026-12-20T10:00:00Z');
 // Noch nicht in der täglichen Prüfung: Datum der Handprüfung statt „Noch nicht bestätigt“.
 assert.deepEqual(historyLinkCheck(g,null,now),{mode:'manual',at:'2026-12-18',issues:{}});
 const links=Object.fromEntries(g.links.map(l=>[l.url,{status:'ok',code:200,lastOkAt:'2026-12-19T08:00:00.000Z'}]));
 assert.deepEqual(historyLinkCheck(g,{checkedAt:'2026-12-19T08:00:00.000Z',links},now),{mode:'auto',at:'2026-12-19T08:00:00.000Z',issues:{}});
 // Ein Link seit mehreren Tagen weg: Hinweis nur an diesem Link.
 const broken={...links,[g.links[4].url]:{status:'gone',code:404,failingSince:'2026-12-15T08:00:00.000Z'}};
 assert.deepEqual(historyLinkCheck(g,{checkedAt:'2026-12-19T08:00:00.000Z',links:broken},now).issues,{glocke:{status:'gone',since:'2026-12-15'}});
 // Ohne geprüftes Datum keine Prüfangabe.
 assert.equal(historyLinkCheck({...g,checkedAt:''},null,now).mode,'none');
});

test('Suche: Stadtarchiv, Stadtgeschichte, Verl früher und Stadtrundgang führen zuerst zu Verl früher',()=>{
 const data={...read('live'),articles:read('articles'),familyGuide:read('family-guide'),verlAbc:read('verl-abc'),openingHours:read('opening-hours'),restaurants:read('restaurants')};
 for(const q of ['Stadtarchiv','Stadtgeschichte','Verl früher','historischer Stadtrundgang','Stadtrundgang','Stadtchronik','stadtarhiv']){
  const [first]=searchApp(q,data,'2026-12-18').sort((a,b)=>b.score-a.score);
  assert.equal(first?.section,'history',q);
  assert.equal(first?.kind,'Suchbereich',q);
 }
 // Das Nachrichtenarchiv bleibt ein eigener Bereich: der Sucheintrag führt nicht dorthin.
 assert.ok(searchApp('Stadtarchiv',data,'2026-12-18').every(r=>r.section!=='archive'));
});
