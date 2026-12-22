import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {combinedEvents,matchesEventPeriod} from './event-catalog.mjs';
import {weekendEvents} from './home-soon.mjs';
import {openingState,hoursForDate} from './local-guide-utils.mjs';
import {searchApp} from './app-search.mjs';
const read=name=>JSON.parse(readFileSync(new URL('../'+name+'.json',import.meta.url)));
const data={...read('live'),openingHours:read('opening-hours'),restaurants:read('restaurants'),familyGuide:read('family-guide'),verlAbc:read('verl-abc'),eventTips:read('event-tips')};
test('22.12.: Wochenendliste und Startseite enthalten denselben datierten Spielzeugmarkt',()=>{
 const records=combinedEvents(data),weekend=records.filter(e=>matchesEventPeriod(e,'weekend','2026-12-22'));
 assert.ok(weekend.some(e=>e.title==='Spielzeugmarkt'&&e.date==='2026-12-27'));
 assert.ok(weekendEvents(data,'2026-12-22').events.some(e=>e.title==='Spielzeugmarkt'));
 assert.ok(records.filter(e=>e.date==='2026-12-27'&&matchesEventPeriod(e,'today','2026-12-27')).some(e=>e.title==='Spielzeugmarkt'));
});
test('Kalender und Tipp zum selben Termin werden einmal gezählt, andere Daten bleiben erhalten',()=>{
 const t={id:'tip',title:'Markttipp',eventTitle:'Markt',sourceURL:'https://example.org/markt',dates:[{date:'2026-12-27'},{date:'2027-01-03'}]};
 const rows=combinedEvents({events:[{id:'one',title:'Markt',date:'2026-12-27',url:t.sourceURL}],eventTips:{items:[t]}});
 assert.equal(rows.length,2);assert.deepEqual(rows.map(e=>e.date),['2026-12-27','2027-01-03']);
});
test('Nur die zwei Entsorgungsorte haben bekannte geschlossene andere Wochentage; Sonderöffnung gewinnt',()=>{
 for(const [id,day] of [['wertstoffhof-verl','samstags'],['gartenabfallannahme-marienstrasse','freitags']]){
  const item=data.openingHours.items.find(x=>x.id===id);
  assert.match(openingState(item,new Date('2026-12-22T11:00:00+01:00')).label,new RegExp('Heute geschlossen.*'+day));
 }
 assert.equal(hoursForDate({id:'anderer-ort',week:Array(7).fill(null)},'2026-12-22'),null);
 const hof=data.openingHours.items.find(x=>x.id==='wertstoffhof-verl');
 assert.deepEqual(hoursForDate(hof,'2027-01-06'),[['14:00','18:00']]);
});
test('Alltagsbegriffe führen zur Übersicht und mehrsprachige Begriffe zur gleichen Sache',()=>{
 for(const [term,id] of [['Schule','abc-schulen'],['arzt','abc-aerzte'],['bibiliothek','bibliothek-verl'],['bus','mobility'],['garbage','waste']])assert.equal(searchApp(term,data,'2026-12-22')[0]?.id,id,term);
 assert.ok(searchApp('bus',data,'2026-12-22').every(x=>!x.title.includes('Büsch')));
 assert.deepEqual(searchApp('аптека',data).map(x=>x.id),searchApp('Apotheke',data).map(x=>x.id));
 const sperr=searchApp('sperrmüll',data).find(x=>x.id==='sperrmuell-anmeldung');assert.equal(sperr?.url,'https://www.verl.de/serviceportal?ansicht=dienstleistung&eintrag=72');
 assert.ok(!searchApp('sperrmüll',{...data,citySearch:{topics:[]}}).some(x=>x.id==='sperrmuell-anmeldung'));
 for(const term of ['Kompost','Frisör','dostehaus','Tanke','Paket','Personalausweis'])assert.ok(searchApp(term,data,'2026-12-22').length,term);
});
