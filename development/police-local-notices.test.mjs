import test from 'node:test';
import assert from 'node:assert/strict';
import {dom, all, txt, decode} from '../sources.mjs';
import {createPoliceSource, mergeOfficialPoliceNotices} from '../police-source.mjs';
import {publicPoliceRows} from '../public-data-policy.mjs';
import {searchApp} from './app-search.mjs';

const original='https://www.presseportal.de/blaulicht/pm/23127/';
const market={id:'6414315', title:'Einbruch in Weihnachtsmarktstand - geringe Menge Bargeld gestohlen'};
const business={id:'6414336', title:'Firmeneinbruch an der Chromstraße'};
const privateCase={id:'9999999', title:'Firmeneinbruch: Foto zur Öffentlichkeitsfahndung'};
const outOfTown={id:'8888888', title:'Firmeneinbruch an der Verler Straße', place:'Gütersloh'};
const now=Date.parse('2026-12-21T14:00:00Z');
const checkedAt=new Date(now).toISOString();
const source=createPoliceSource({dom, all, txt, decode});
const lead=({place='Verl'})=>`Gütersloh (ots) - ${place} (MK) - Nicht zur Übernahme bestimmter Beispieltext.`;
const rss=rows=>'<rss><title>Presseportal.de - Polizei Gütersloh</title>'+
 rows.map(x=>`<item><title>${x.title}</title><link>${original}${x.id}</link><pubDate>Mon, 21 Dec 2026 10:45:00 GMT</pubDate><description><![CDATA[${lead(x)}]]></description></item>`).join('')+'</rss>';
const list=rows=>rows.map(x=>`<article><div>21.12.2026</div><h3><a href="${original}${x.id}">${x.title}</a></h3><p>${lead(x)}</p></article>`).join('');

test('both local official notices survive aggregation and remain distinct neutral links',()=>{
 const rows=[market,business,privateCase,outOfTown];
 const data=mergeOfficialPoliceNotices([...source.parseRSS(rss(rows),checkedAt),...source.parseList(list(rows),checkedAt)]);
 const safe=publicPoliceRows(data,now);
 assert.deepEqual(safe.map(x=>[x.title,x.sourceURL]),[
  ['Firmeneinbruch in Verl',original+business.id],
  ['Einbruch an einem Weihnachtsmarktstand in Verl',original+market.id],
 ]);
 assert.deepEqual(publicPoliceRows(safe,now),safe,'neutral labels survive the publication filter again');
 assert.ok(safe.every(x=>x.kind==='source-note'&&x.paragraphs.length===0));
 assert.ok(!JSON.stringify(safe).includes('Chromstraße'));
});

test('app search points to official and distinguishable sources, including when a term is misspelled',()=>{
 const items=publicPoliceRows(mergeOfficialPoliceNotices(source.parseRSS(rss([market,business]),checkedAt)),now);
 const data={police:{items:[...items,{...items[0],sourceURL:'https://example.test/6414336'}]}};
 for(const [query,id] of [['Weihnachtsmarktstand',market.id],['Firmeneinbruch',business.id],['Firmenenbruch',business.id],['Einbruch Firma',business.id]]){
  const first=searchApp(query,data).find(x=>x.kind==='Polizeimeldung');
  assert.equal(first?.url,original+id,query);
  assert.equal(first?.section,'services');
 }
 assert.ok(searchApp('Einbruch',data).filter(x=>x.kind==='Polizeimeldung').every(x=>x.url.startsWith(original)));
});
