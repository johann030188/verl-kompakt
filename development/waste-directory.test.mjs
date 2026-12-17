import test from 'node:test';
import assert from 'node:assert/strict';
import {parseStreetLabel,parseHouseNumber,buildStreetIndex,suggestStreets,houseFromQuery,resolveDistrict,resolveChoice,upcomingWaste,yearCoverage,parsePublicWaste,loadPublicWaste,readWasteChoice,saveWasteChoice,WASTE_CHOICE_KEY,PUBLIC_WASTE_CACHE,rangeText} from './waste-directory.mjs';
import {wasteFixture} from './waste-fixture.mjs';

const memory=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),m}};
const fixture=wasteFixture('2026-12-17');
const index=buildStreetIndex(fixture.streets);
const group=name=>index.find(g=>g.street===name);

test('Hausnummernbereiche des Straßenverzeichnisses werden gelesen',()=>{
 assert.deepEqual(parseStreetLabel('Amselweg'),{street:'Amselweg',ranges:null});
 const a=parseStreetLabel('Lindenallee von Hs-Nr 6-113c');
 assert.equal(a.street,'Lindenallee');assert.deepEqual(a.ranges,[{from:{n:6,s:''},to:{n:113,s:'c'}}]);
 assert.deepEqual(parseStreetLabel('Rosenweg Hs-Nr 145').ranges,[{from:{n:145,s:''},to:{n:145,s:''}}]);
 assert.equal(parseStreetLabel('Sendweg von Hs-Nr 1-115 u. 288-434').ranges.length,2);
 assert.equal(parseStreetLabel('Ringweg von Hs-Nr 50-10').unreadable,true,'umgekehrter Bereich ist nicht lesbar');
 assert.deepEqual(parseHouseNumber(' 12 A '),{n:12,s:'a'});
 assert.equal(parseHouseNumber('12-14'),null);
 assert.equal(rangeText(a.ranges[0]),'6–113c');
});

test('Straßenindex fasst doppelte Zeilen zusammen und erkennt geteilte Straßen',()=>{
 assert.equal(group('Östernweg').entries.length,1);
 assert.equal(group('Östernweg').multi,false);
 assert.equal(group('Sendweg').multi,true);
 assert.equal(group('Lindenallee').entries.length,2);
 assert.equal(index.filter(g=>g.street==='Lindenallee').length,1,'eine Straße erscheint nur einmal als Vorschlag');
});

test('Vorschläge: Anfang, Teilwort, Abkürzung „Str.“ und kleine Tippfehler',()=>{
 assert.equal(suggestStreets(index,'bahn')[0].street,'Bahnhofstraße');
 assert.equal(suggestStreets(index,'Bahnhofstr.')[0].street,'Bahnhofstraße');
 assert.equal(suggestStreets(index,'Bahnhofstrasse')[0].street,'Bahnhofstraße');
 assert.equal(suggestStreets(index,'hofstr')[0].street,'Bahnhofstraße');
 assert.equal(suggestStreets(index,'Hauptsrtaße')[0].street,'Hauptstraße','vertauschte Buchstaben');
 assert.equal(suggestStreets(index,'ostern')[0].street,'Östernweg','Umlaut ohne Punkte');
 assert.equal(suggestStreets(index,'Sendweg 120')[0].street,'Sendweg','Hausnummer im Suchfeld');
 assert.deepEqual(suggestStreets(index,'Zypressenpfad'),[],'unbekannte Straße');
 assert.deepEqual(suggestStreets(index,'a'),[],'erst ab zwei Zeichen');
 assert.equal(houseFromQuery('Sendweg 12 a'),'12a');
 assert.equal(houseFromQuery('Sendweg'),'');
});

test('Bezirk: eindeutige Straße direkt, geteilte Straße nur mit passender Hausnummer',()=>{
 assert.deepEqual(resolveDistrict(group('Amselweg')),{status:'ok',district:2});
 assert.deepEqual(resolveDistrict(group('Sendweg')),{status:'need-house'});
 assert.deepEqual(resolveDistrict(group('Sendweg'),'1'),{status:'ok',district:4,house:'1'});
 assert.deepEqual(resolveDistrict(group('Sendweg'),'300'),{status:'ok',district:4,house:'300'});
 assert.deepEqual(resolveDistrict(group('Sendweg'),'141'),{status:'ok',district:3,house:'141'});
 assert.deepEqual(resolveDistrict(group('Sendweg'),'120'),{status:'unclear',house:'120'},'Lücke zwischen den Bereichen: keine Termine raten');
 assert.deepEqual(resolveDistrict(group('Lindenallee'),'113c'),{status:'ok',district:4,house:'113c'});
 assert.equal(resolveDistrict(group('Lindenallee'),'113d').status,'unclear');
 assert.equal(resolveDistrict(group('Rosenweg'),'145').district,4);
 assert.equal(resolveDistrict(group('Rosenweg'),'145a').status,'unclear');
 assert.equal(resolveDistrict(group('Rosenweg'),'zwölf').status,'invalid-house');
 assert.equal(resolveDistrict(undefined).status,'unknown');
 assert.equal(resolveChoice(index,{street:'sendweg',house:'150',rhythm:'2'}).district,3);
 assert.equal(resolveChoice(index,{street:'Gibtsnichtweg',house:'',rhythm:'2'}).status,'unknown');
 assert.equal(resolveChoice(index,null),null);
});

test('Nächste Leerungen und Rhythmus der grauen Tonne',()=>{
 const data=parsePublicWaste(fixture);
 const two=upcomingWaste(data,2,'2',fixture.dates[0].date),four=upcomingWaste(data,2,'4',fixture.dates[0].date);
 assert.ok(two.length>four.length,'Zusatzleerungen nur beim 2-Wochen-Rhythmus');
 assert.ok(four.every(x=>!x.extra));
 assert.ok(two.every(x=>x.district===2&&x.date>=fixture.dates[0].date));
 assert.ok(data.dates.some(x=>x.type==='Biotonne'));
});

test('Folgejahr: klarer Hinweis, wenn noch keine bestätigten Termine vorliegen',()=>{
 const only2026={...fixture,dates:fixture.dates.filter(x=>x.date<'2027-01-01'),through:'2026-12-31'};
 const data={dates:only2026.dates};
 assert.deepEqual(yearCoverage(data,1,'2026-12-17').warnNextYear,true);
 assert.equal(yearCoverage(data,1,'2026-12-17').nextYear,2027);
 assert.equal(yearCoverage({dates:fixture.dates},1,'2026-12-17').warnNextYear,false);
 const spring=wasteFixture('2027-03-01',{days:200});
 assert.equal(yearCoverage({dates:spring.dates},1,'2027-03-01').warnNextYear,false,'im Frühjahr ohne Grund kein Hinweis');
});

test('Öffentliche Datei wird streng geprüft',()=>{
 assert.equal(parsePublicWaste(fixture).streets.length,fixture.streets.length);
 assert.equal(parsePublicWaste({...fixture,dates:fixture.dates.map(x=>x.type==='Biotonne'?{...x,type:'Bio'}:x)}).dates.some(x=>x.type==='Biotonne'),true);
 assert.throws(()=>parsePublicWaste({...fixture,format:'x'}));
 assert.throws(()=>parsePublicWaste({...fixture,streets:fixture.streets.slice(0,10)}));
 assert.throws(()=>parsePublicWaste({...fixture,dates:fixture.dates.filter(x=>x.district!==5)}),'alle fünf Bezirke nötig');
 assert.throws(()=>parsePublicWaste({...fixture,dates:[...fixture.dates,{date:'2026-02-30',district:1,type:'Restmüll',extra:false}]}));
 assert.throws(()=>parsePublicWaste({...fixture,dates:[...fixture.dates,{date:'2026-12-30',district:1,type:'Sperrmüll',extra:false}]}));
});

test('Laden: online neu, offline aus dem Gerätespeicher, entfernte Datei löscht die Kopie',async()=>{
 const storage=memory();
 const ok=async()=>({ok:true,status:200,json:async()=>fixture});
 const urls=[];
 const first=await loadPublicWaste('/verl-kompakt/abfall.json',{fetchImpl:async(u)=>{urls.push(u);return ok()},storage});
 assert.equal(first.origin,'public');assert.match(urls[0],/^\/verl-kompakt\/abfall\.json\?t=\d+$/);
 assert.ok(storage.getItem(PUBLIC_WASTE_CACHE));
 const offline=await loadPublicWaste('/x',{fetchImpl:async()=>{throw new Error('offline')},storage});
 assert.equal(offline.origin,'cached');
 assert.equal(await loadPublicWaste('/x',{fetchImpl:async()=>({ok:false,status:404}),storage}),null);
 assert.equal(storage.getItem(PUBLIC_WASTE_CACHE),null);
 assert.equal(await loadPublicWaste('/x',{fetchImpl:async()=>{throw new Error('offline')},storage}),null);
});

test('Auswahl wird nur auf Wunsch gemerkt und sauber gelesen',()=>{
 const storage=memory();
 assert.equal(readWasteChoice(storage),null);
 saveWasteChoice({street:'Sendweg',house:'12a',rhythm:'4',extra:'nicht speichern'},storage);
 assert.deepEqual(JSON.parse(storage.getItem(WASTE_CHOICE_KEY)),{street:'Sendweg',house:'12a',rhythm:'4'});
 assert.deepEqual(readWasteChoice(storage),{street:'Sendweg',house:'12a',rhythm:'4'});
 saveWasteChoice(null,storage);
 assert.equal(storage.getItem(WASTE_CHOICE_KEY),null);
 storage.setItem(WASTE_CHOICE_KEY,'{"street":42}');assert.equal(readWasteChoice(storage),null);
 storage.setItem(WASTE_CHOICE_KEY,'kaputt');assert.equal(readWasteChoice(storage),null);
});
