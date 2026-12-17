import test from 'node:test';
import assert from 'node:assert/strict';
import {searchScore} from './search-utils.mjs';
import {searchApp} from './app-search.mjs';
import {setTranslations} from './language.mjs';

test('typos, transpositions and punctuation find the intended name',()=>{
 for(const query of ['dostehaus','drsotehaus','drostehaus','Droste Haus']){
  assert.ok(searchScore(query,'Droste-Haus')>0,query);
 }
 for(const query of ['ewims',"Evim's",'evim’s']){
  assert.ok(searchScore(query,'Evim’s')>0,query);
 }
 assert.ok(searchScore('bibiliothek','Bibliothek Verl')>0);
});
test('short words and numbers do not generate approximate matches',()=>{
 assert.equal(searchScore('3','7 Jahre'),0);
 assert.equal(searchScore('bad','Bus'),0);
 assert.equal(searchScore('xyzqqq','Droste-Haus'),0);
 assert.equal(searchScore('Laub','Zweite Nummer laut Stadt Verl'),0);
 assert.ok(searchScore('luab','Laub und Rasenschnitt')>0);
});
test('multiple meaningful words must match',()=>{
 assert.equal(searchScore('dostehaus bananen','Droste-Haus Kurse Kinder'),0);
 assert.ok(searchScore('dostehaus kurse','Droste-Haus Kurse Kinder')>0);
 assert.ok(searchScore('Muell','Müllabfuhr')>0);
});
test('a provider or restaurant can be opened ahead of an incidental news mention',()=>{
 const data={restaurants:{items:[{id:'evim',title:'Evim’s',cuisine:'Türkisch',sourceURL:'https://www.evimsrestaurant.de/'}]},
  events:[{id:'film',title:'Familienkino im Droste-Haus',date:'2027-01-31'}],
  articles:[{id:'incidental',title:'Neuer Kurs in Verl',summary:'Ein Angebot im Droste-Haus.'}]};
 assert.equal(searchApp('dostehaus',data,'2026-12-02')[0].title,'Droste-Haus');
 assert.equal(searchApp('ewims',data,'2026-12-02')[0].id,'evim');
 assert.deepEqual(searchApp('xyzqqq',data,'2026-12-02'),[]);
 assert.deepEqual(searchApp('Wohngeld',data,'2026-12-02'),[]);
});
test('existing Russian search terms still match',()=>{
 setTranslations({'Bibliothek':'Библиотека'});
 assert.ok(searchApp('библиотека',{},'2026-12-02').some(r=>r.title==='Bibliothek Verl'));
 setTranslations({});
});

test('everyday searches prioritize a direct place or app section',async()=>{
 const {searchApp}=await import('./app-search.mjs');
 const data={articles:[{id:'one',title:'Müll',summary:'Restmüll und Müllabfuhr'},{id:'two',title:'Bus',summary:'Fahrten'}],openingHours:{items:[{id:'bibliothek-verl',title:'Bibliothek Verl',category:'Bibliothek',sourceURL:'https://www.bibliothek.verl.de/'}]}};
 assert.equal(searchApp('Müll',data)[0].id,'waste');
 assert.equal(searchApp('Bibliothek',data)[0].id,'bibliothek-verl');
 assert.equal(searchApp('Bus',data)[0].section,'mobility');
});

test('rentals and food use the shared directory without duplicate restaurant results',()=>{
 const data={restaurants:{items:[{id:'sample-bistro',title:'Musterbistro',sourceURL:'https://example.org/',cuisine:'Bistro'}]}};
 const food=searchApp('Musterbistro',data).filter(r=>r.id==='sample-bistro');
 assert.equal(food.length,1);assert.equal(food[0].section,'restaurants');
 assert.equal(searchApp('Saal mieten',data)[0].id,'rooms-directory');
 assert.equal(searchApp('Hühnerstall',data).find(r=>r.id==='huehnerstall').section,'rooms');
});

test('a match at the start of a word ranks above one inside a word', () => {
  assert.ok(searchScore('Laub', 'Laub und Rasenschnitt') > searchScore('Laub', 'Reisebüro Urlaub'));
  assert.equal(searchScore('Laub', 'Laub und Rasenschnitt'), 80);
});

test('FLY is found even when its program has no dated events (holiday break)', () => {
  const results = searchApp('FLY', {articles: [], flyProgram: {events: []}}, '2026-12-18');
  assert.equal(results[0]?.id, 'fly-program');
  assert.equal(results[0]?.section, 'events');
});
