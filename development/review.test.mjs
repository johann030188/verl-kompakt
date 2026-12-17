import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {eventIdentity,eventSettingOf,featuredEvents,featuredEventKeys,matchesEventExtras,upcomingEvent} from './event-catalog.mjs';
import {giftsSearch,LOCAL_MARKET} from './discovery.mjs';
import {searchApp} from './app-search.mjs';
import {rankTopics,serviceRows,publicCityTopic} from './city-search.mjs';
import {calculateEventTotal} from './event-tools.mjs';
import {parseDrosteRegistration} from '../family-sources.mjs';
const read=name=>JSON.parse(readFileSync(new URL('../'+name+'.json',import.meta.url)));
test('Anmeldestart mit oder ohne Uhrzeit, kein globaler Telefonhinweis',()=>{
 for(const [suffix,expected] of [['',undefined],[' um 7 Uhr','07:00'],[' um 07:30 Uhr','07:30']]){
  const parsed=parseDrosteRegistration('<p>Die Ferienangebote für die Oster- und Sommerferien 2027 sind ab dem 01.12.26'+suffix+' buchbar!</p>','<p>Kursprogramm: Für 2026: Anmelden nur per E-Mail oder telefonisch!</p>');
  assert.equal(parsed.items[0].date,'2026-12-01');assert.equal(parsed.items[0].time,expected); assert.doesNotMatch(parsed.bookingNotice,/telefonisch/);
 }
});
test('Stadt-Treffer und passende Bibliothekslinks bleiben verfügbar',()=>{
 const data={...read('live'),eventTips:read('event-tips')};
 assert.ok(searchApp('Bibliothek Katalog',data,'2026-11-30').some(r=>r.id==='library-catalog'));
 assert.ok(rankTopics('Personalausweis',data.citySearch.topics).length);
});
test('Endzeit, eindeutige Orte und nur bestätigter Gratiseintritt',()=>{
 assert.equal(upcomingEvent({date:'2026-11-30',endTime:'17:00'},'2026-11-30','17:00'),false);
 assert.equal(upcomingEvent({date:'2026-11-30',time:'17:00'},'2026-11-30','18:00'),true);
 assert.equal(eventSettingOf({location:'Bibliothek Verl'}),'indoor');
 assert.equal(eventSettingOf({location:'Sportanlage'}),'');
 const data={eventPrices:{items:[{id:'one',free:true},{id:'two',free:false}]}};
 assert.equal(matchesEventExtras({id:'one'},data,true,''),true);
 assert.equal(matchesEventExtras({id:'two'},data,true,''),false);
 assert.equal(matchesEventExtras({id:'unknown'},data,true,''),false);
});
test('Mehrfachtermine werden bei identischer Quelle oder Titel abgeglichen',()=>{
 const t={title:'Verler Adventsmarkt',sourceURL:'https://example.test/a',dates:[{date:'2026-12-05'},{date:'2026-12-06'}]};
 const tips=featuredEvents({eventTips:{items:[t]}},'2026-12-05','11:00');
 const keys=featuredEventKeys(tips);
 assert.ok(eventIdentity({title:'VERLER ADVENTSMARKT',date:'2026-12-06'}).some(key=>keys.has(key)));
 assert.ok(!eventIdentity({title:t.title,date:'2026-12-07'}).some(key=>keys.has(key)));
});
test('Angebotssuche bleibt auf der verifizierten Kleinanzeigen-Rubrik in Verl',()=>{
 assert.equal(giftsSearch(''),LOCAL_MARKET.free);
 assert.equal(giftsSearch('Kinderbücher'),LOCAL_MARKET.free.replace('/c192','/kinderb%C3%BCcher/k0c192'));
});

test('Entfernte Themen bleiben in App-Suche, Live-Verzeichnis und alten Favoriten ausgeblendet',()=>{
 const data=read('live');
 const rows=serviceRows({data:{dienstleistungen:[{id:75,leistungsname:'Familienpass'},{id:80,leistungsname:'Wohngeld'},{id:6,leistungsname:'Pflegewohngeld'},{id:28,leistungsname:'Beistandschaften'}]}});
 assert.deepEqual(rows.map(r=>r.id),['service-28']);
 assert(!publicCityTopic({title:'Alter Favorit',url:'https://www.verl.de/serviceportal?eintrag=75&ansicht=dienstleistung'}));
 assert(data.citySearch.topics.every(publicCityTopic));
 for (const q of ['Familienpass','Familien-Pass','Wohngeld','Wohn-Geld','Mietzuschuss','Жилищное пособие','семейная карта','семейный пропуск']){
   assert.deepEqual(rankTopics(q,data.citySearch.topics),[],q);
   assert.deepEqual(searchApp(q,data,'2026-12-02'),[],q);
 }
});
test('Reguläre Eintrittspreise, freier Eintritt und normale Familienkarten funktionieren',()=>{
 assert.equal(calculateEventTotal({free:true,bookingFeeStatus:'included'},1,0,[]).totalEUR,0);
 const prices={regular:{adultEUR:6,childEUR:3,childAgeMin:2,childAgeMax:12,familyEUR:13,familyAdults:2,familyChildren:2},bookingFeeStatus:'included'};
 const result=calculateEventTotal(prices,2,2,[7,10]);
 assert.equal(result.totalEUR,13);assert.equal(result.usedFamilyTicket,true);
 assert.equal(calculateEventTotal({regular:{adultEUR:6}},1,0,[]).entryEUR,6);
 assert.equal(calculateEventTotal(prices,2,2,[7,13]).totalEUR,null);
});

test('Dashboard registriert den Service Worker für Offline-Nutzung und Updates', () => {
 const src=readFileSync(new URL('./Dashboard.tsx',import.meta.url),'utf8');
 assert.match(src,/navigator\.serviceWorker\.register\(BASE\+'sw\.js',\{updateViaCache:'none'\}\)/);
});
