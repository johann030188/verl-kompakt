import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openingDirectory,findDirectoryPlaces} from './opening-directory.mjs';
import {hoursForDate,openingState,formatHourRanges} from './local-guide-utils.mjs';
import {searchApp} from './app-search.mjs';
import {hoursFingerprint,hoursTokens,nextRestaurantItem,refreshRestaurantChecks,dueForCheck} from '../restaurant-check-source.mjs';

const read=name=>JSON.parse(readFileSync(new URL('../'+name+'.json',import.meta.url)));
const restaurants=read('restaurants'),openingHours=read('opening-hours');
const contacts=JSON.parse(readFileSync(new URL('./directory-contacts.json',import.meta.url)));
const byId=id=>restaurants.items.find(x=>x.id===id);
// Opening states are checked as if the entry had just been confirmed (entries older than 72 h show „bitte prüfen“).
const fresh=(id,now)=>({...byId(id),checkedAt:new Date(now.getTime()-3600000).toISOString()});
const stateAt=(id,date,time)=>{const now=at(date,time);return openingState(fresh(id,now),now).label};
const NEW=['bistro-le-coq-kaunitz','buermanns-hof-verl','haus-henkenjohann-verl','haus-ohlmeyer-verl','koetterhaus-cafe-kaunitz'];
// Berlin is UTC+1 in December.
const at=(date,time)=>new Date(date+'T'+time+':00+01:00');

test('Restaurants: every entry has a checked https source, a full week and no unconfirmed delivery claims',()=>{
 const ids=new Set();
 for(const r of restaurants.items){
  assert.ok(!ids.has(r.id),r.id);ids.add(r.id);
  assert.match(r.sourceURL,/^https:\/\//,r.id);
  if(r.menuURL)assert.match(r.menuURL,/^https:\/\//,r.id);
  if(r.bookingURL)assert.match(r.bookingURL,/^https:\/\//,r.id);
  assert.equal(r.week.length,7,r.id);
  for(const day of r.week)assert.ok(day===null||Array.isArray(day),r.id);
  assert.ok(Number.isFinite(Date.parse(r.checkedAt)),r.id);
  assert.ok(r.delivery&&r.pickup,r.id);
  if(r.delivery.available===true)assert.ok(r.delivery.sourceURL,r.id);
 }
 for(const id of NEW)assert.ok(byId(id),id);
});

test('Restaurants: new entries are findable by name, typo and offer',()=>{
 const rows=openingDirectory(openingHours,restaurants);
 const first=q=>findDirectoryPlaces(rows,{query:q}).map(x=>x.id);
 assert.equal(first('koetterhaus')[0],'koetterhaus-cafe-kaunitz');
 assert.equal(first('Frühstück')[0],'koetterhaus-cafe-kaunitz');
 assert.equal(first('lecoq')[0],'bistro-le-coq-kaunitz');
 assert.equal(first('buermanns hof')[0],'buermanns-hof-verl');
 assert.ok(first('Kneipe').includes('buermanns-hof-verl'));
 assert.ok(first('Ohlmeyer').includes('haus-ohlmeyer-verl'));
 assert.ok(first('Ohlmeyer').includes('haus-ohlmeyer-feiern'));
 assert.ok(first('Henkenjohann').includes('haus-henkenjohann-verl'));
 const app=searchApp('Restaurant Kaunitz',{openingHours,restaurants}).map(x=>x.id);
 for(const id of ['fordkorts-kaunitz','bistro-le-coq-kaunitz'])assert.ok(app.includes(id),id);
});

test('Bürmann’s Hof: Saturday night runs past midnight into Sunday',()=>{
 const id='buermanns-hof-verl';
 assert.equal(stateAt(id,'2026-12-19','23:30'),'Laut Wochenplan jetzt geöffnet');
 assert.equal(stateAt(id,'2027-01-10','00:30'),'Laut Wochenplan jetzt geöffnet');
 assert.equal(stateAt(id,'2027-01-10','01:30'),'Laut Wochenplan jetzt geschlossen');
 assert.equal(stateAt(id,'2027-01-11','18:00'),'Heute regulär geschlossen');
});

test('Haus Ohlmeyer: days on request stay unconfirmed and the published holiday plan wins',()=>{
 const r=byId('haus-ohlmeyer-verl');
 // Tuesday and Sunday lunch are only on request: no confirmed opening.
 assert.equal(hoursForDate(r,'2027-01-05'),null);
 assert.equal(formatHourRanges(hoursForDate(r,'2027-01-05')),'Nicht bestätigt');
 assert.deepEqual(hoursForDate(r,'2027-01-06'),[]);
 assert.deepEqual(hoursForDate(r,'2027-01-07'),[['17:00',null]]);
 assert.deepEqual(r.kitchenWeek[3],[['18:00',null]]);
 // Christmas: lunch on the 1st holiday, closed on the 24th, extra evenings on 29/30 Dec.
 assert.deepEqual(hoursForDate(r,'2026-12-25'),[['11:30','14:30']]);
 assert.equal(stateAt(r.id,'2026-12-25','12:00'),'Laut Wochenplan jetzt geöffnet');
 assert.equal(stateAt(r.id,'2026-12-24','18:00'),'Laut veröffentlichtem Sonderplan geschlossen');
 assert.deepEqual(hoursForDate(r,'2026-12-29'),[['17:00',null]]);
 assert.deepEqual(hoursForDate(r,'2026-12-30'),[['17:00',null]]);
 assert.deepEqual(hoursForDate(r,'2027-01-01'),[]);
});

test('New restaurants: only business landline numbers, no private contact data',()=>{
 for(const id of ['bistro-le-coq-kaunitz','buermanns-hof-verl','haus-henkenjohann-verl','haus-ohlmeyer-verl']){
  assert.match(contacts[id].phone,/^0\d{3,4} \d{3,8}$/,id);
  assert.doesNotMatch(contacts[id].phone,/^01[5-7]/,id);
 }
 // The café only lists a mobile number; it is not copied into the public directory.
 assert.equal(contacts['koetterhaus-cafe-kaunitz'],undefined);
 for(const id of NEW){
  const text=JSON.stringify(byId(id));
  assert.doesNotMatch(text,/@|Inhaber|Betreiberin|Mobil/,id);
 }
});

const PAGE=hours=>'<html><body><nav>Start</nav><h2>Unsere Speisen</h2><p>Schnitzel 12,90 €</p><h3>Öffnungszeiten</h3><p>'+hours+'</p></body></html>';
test('Restaurant check: fingerprint covers only days, times and closures near the opening hours',()=>{
 assert.equal(hoursTokens(PAGE('Mo Ruhetag<br>Di&nbsp;–&nbsp;Fr ab 18.00 Uhr, Sa 11 - 14 Uhr und 17.00Uhr bis 22:00')),'montag ruhetag dienstag freitag 18:00 samstag 11:00 14:00 17:00 22:00');
 const a=hoursFingerprint(PAGE('Di – Fr ab 18 Uhr')),b=hoursFingerprint(PAGE('Di – Fr ab 18 Uhr').replace('12,90','13,50'));
 assert.equal(a.hash,b.hash,'a new menu price is not an hours change');
 assert.notEqual(a.hash,hoursFingerprint(PAGE('Di – Fr ab 17 Uhr')).hash);
 assert.throws(()=>hoursFingerprint('<p>'+'Herzlich willkommen. '.repeat(10)+'</p>'),/Kein Zeiten-Abschnitt/);
});

test('Restaurant check: unchanged hours confirm the entry, changes and failures never do',()=>{
 const now=new Date('2026-12-20T08:00:00Z'),fp=hoursFingerprint(PAGE('Do – Sa 18:00 – 23:00 Uhr'));
 const item={id:'x',sourceURL:'https://example.org/',checkedAt:'2026-12-17T19:15:00.000Z',status:'ok',hoursCheck:{fingerprint:fp.hash,status:'same',lastRunAt:'2026-12-19T08:00:00.000Z'}};
 const same=nextRestaurantItem(item,{fingerprint:fp},now);
 assert.equal(same.checkedAt,now.toISOString());
 assert.equal(same.hoursCheck.status,'same');
 const changed=nextRestaurantItem(item,{fingerprint:hoursFingerprint(PAGE('Mi – Sa 17:00 – 23:00 Uhr'))},now);
 assert.equal(changed.checkedAt,item.checkedAt);
 assert.equal(changed.status,'changed');
 assert.equal(changed.hoursCheck.candidate.tokens,'mittwoch samstag 17:00 23:00');
 assert.equal(openingState(changed,now).label,'Aktuellen Stand bitte prüfen');
 // The page returns to the checked state: the warning disappears again.
 const back=nextRestaurantItem(changed,{fingerprint:fp},new Date('2026-12-20T21:00:00Z'));
 assert.equal(back.status,'ok');assert.equal(back.hoursCheck.candidate,undefined);assert.equal(back.hoursCheck.changedAt,undefined);
 const failed=nextRestaurantItem(item,{error:'Quelle antwortet mit HTTP 503'},now);
 assert.equal(failed.checkedAt,item.checkedAt);assert.equal(failed.hoursCheck.status,'error');assert.equal(failed.status,'ok');
 const unverified=nextRestaurantItem({...item,hoursCheck:undefined},{fingerprint:fp},now);
 assert.equal(unverified.checkedAt,item.checkedAt,'without a checked fingerprint nothing is confirmed');
 assert.equal(unverified.hoursCheck.status,'pending');assert.equal(unverified.hoursCheck.candidate.hash,fp.hash);
});

test('Restaurant check: each page is fetched at most every 12 hours and all stored fingerprints are valid',async()=>{
 const now=new Date('2026-12-18T12:00:00Z');
 assert.equal(dueForCheck({hoursCheck:{lastRunAt:'2026-12-18T02:00:00.000Z'}},now),false);
 assert.equal(dueForCheck({hoursCheck:{lastRunAt:'2026-12-17T23:00:00.000Z'}},now),true);
 assert.equal(dueForCheck({},now),true);
 const calls=[];
 const data={items:[{id:'a',sourceURL:'https://a.example/',hoursCheck:{lastRunAt:'2026-12-18T11:00:00.000Z'}},{id:'b',sourceURL:'https://b.example/',checkedAt:'2026-12-10T00:00:00.000Z'},{id:'c',sourceURL:'http://c.example/'}]};
 const next=await refreshRestaurantChecks(data,async url=>{calls.push(url);return PAGE('Mo – So 12 – 22 Uhr')},now);
 assert.deepEqual(calls,['https://b.example/']);
 assert.equal(next.items[1].hoursCheck.status,'pending');
 for(const r of restaurants.items.filter(x=>x.hoursCheck?.fingerprint))assert.match(r.hoursCheck.fingerprint,/^[0-9a-f]{20}$/,r.id);
 for(const id of NEW)assert.ok(byId(id).hoursCheck?.fingerprint,id);
});
