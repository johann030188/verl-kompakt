import test from 'node:test';
import assert from 'node:assert/strict';
import {searchApp} from './app-search.mjs';

const today='2026-12-18';
const data={events:[
 {id:'yesterday',title:'Konzert gestern',date:'2026-12-17',time:'18:00'},
 {id:'market',title:'Wochenmarkt',date:today,time:'09:00'},
 {id:'christmas',title:'Verler Weihnachtstreff',date:today,time:'16:00'},
 {id:'tomorrow',title:'Konzert morgen',date:'2026-12-19',time:'18:00'},
],articles:[{id:'news',title:'Termine heute in Verl',summary:'Ein Rückblick.'}]};

test('Termine heute und die Alltagsfrage finden nur bestätigte Termine dieses Tages',()=>{
 for(const query of ['Termine heute','Veranstaltungen heute','Was ist heute in Verl los?']) {
  const hits=searchApp(query,data,today);
  assert.deepEqual(hits.map(x=>x.id),['market','christmas'],query);
  assert.ok(hits.every(x=>x.section==='events'),query);
 }
});

test('heutige Termine aus den ergänzenden Kalenderquellen sind ebenfalls auffindbar',()=>{
 const sources={venueEvents:{items:[{id:'venue',title:'Kulturabend',date:today}]},
  flyProgram:{events:[{id:'fly',title:'Jugendtreff',date:today}]}};
 assert.deepEqual(new Set(searchApp('Termine heute',sources,today).map(x=>x.id)),new Set(['venue','fly']));
});

test('ohne bestätigte Termine heute werden keine anderen Tage oder Nachrichten angeboten',()=>{
 assert.deepEqual(searchApp('Termine heute',data,'2026-12-20'),[]);
});

test('die Suche nach einem Veranstaltungsnamen findet weiterhin kommende Termine',()=>{
 assert.equal(searchApp('Konzert morgen',data,today)[0]?.id,'tomorrow');
 assert.equal(searchApp('Müllabfuhr',data,today)[0]?.id,'waste');
});
