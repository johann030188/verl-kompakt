import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {followUpOf,groupFollowUps} from './news-feed.mjs';
const row=(id,source,publishedAt,title)=>({id,source,publishedAt,title});

test('News: Vorbericht und Bericht derselben Quelle werden zu einer Karte',()=>{
 const preview=row('a','Die Glocke','2026-11-20','Geflügelschau am 21. und 22. November in Kaunitz');
 const result=row('b','Die Glocke','2026-11-23','Geflügelschau in Kaunitz zeigte mehr als 1.000 Tiere');
 assert.ok(followUpOf(result,preview));
 const grouped=groupFollowUps([result,preview]);
 assert.equal(grouped.length,1);
 assert.deepEqual(grouped[0].earlier.map(x=>x.id),['a']);
});

test('News: verschiedene Spiele, Quellen oder lange Abstände bleiben getrennt',()=>{
 const a=row('a','FUSSBALL.DE','2026-11-22','Kreispokal der B-Juniorinnen: Spielplan führt SC Verl am 28. November in Spexard');
 const b=row('b','FUSSBALL.DE','2026-11-21','A-Junioren des SC Verl verlieren Kreispokalfinale nach Elfmeterschießen');
 assert.equal(followUpOf(a,b),false,'B-Juniorinnen und A-Junioren sind verschiedene Spiele');
 const c=row('c','Stadt Verl','2026-11-23','Geflügelschau in Kaunitz zeigte mehr als 1.000 Tiere');
 const d=row('d','Die Glocke','2026-11-20','Geflügelschau am 21. und 22. November in Kaunitz');
 assert.equal(followUpOf(c,d),false,'Andere Quelle');
 const e=row('e','Die Glocke','2026-11-10','Geflügelschau am 21. und 22. November in Kaunitz');
 assert.equal(followUpOf(c,{...e,source:'Stadt Verl'}),false,'Mehr als vier Tage');
});

test('News: Zusammenfassen verliert keine Meldung im echten Stand',()=>{
 const articles=JSON.parse(readFileSync(new URL('../articles.json',import.meta.url)));
 const grouped=groupFollowUps(articles);
 const ids=grouped.flatMap(a=>[a.id,...(a.earlier||[]).map(x=>x.id)]);
 assert.equal(ids.length,articles.length);
 assert.equal(new Set(ids).size,articles.length);
 assert.ok(grouped.length>=articles.length-10,'Es werden ungewöhnlich viele Meldungen zusammengefasst');
});
