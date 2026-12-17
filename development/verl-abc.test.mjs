import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {searchApp} from './app-search.mjs';
import {directoryLinkURLs} from '../directory-links-source.mjs';
const abc=JSON.parse(fs.readFileSync(new URL('../verl-abc.json',import.meta.url)));
const GROUPS=['Familie & Bildung','Freizeit & Gemeinschaft','Gesundheit, Alter & Pflege','Umwelt & Abfall','Unterwegs','Rathaus & Alltag'];
test('Verl A–Z entries are short own texts with checked https links',()=>{
 const ids=new Set();
 for(const x of abc.items){
  assert.ok(!ids.has(x.id),x.id);ids.add(x.id);
  assert.ok(GROUPS.includes(x.group),x.id+': '+x.group);
  assert.ok(x.title&&x.description.length>40&&x.description.length<420,x.id);
  assert.ok(Date.parse(x.checkedAt),x.id);
  assert.ok(x.links.length>=1,x.id);
  for(const l of x.links){assert.match(l.url,/^https:\/\//,x.id);assert.ok(l.label,x.id);}
  // No staff names, e-mail addresses or private details in the public file.
  assert.doesNotMatch(JSON.stringify(x),/@|\bHerr\b|\bFrau\b/,x.id);
 }
 assert.ok(abc.items.length>=15);
});
test('Verl A–Z is found by everyday words and its links are part of the daily link check',()=>{
 const first=q=>searchApp(q,{verlAbc:abc},'2026-12-17')[0]?.id;
 assert.equal(first('Gottesdienst'),'abc-kirchen');
 assert.equal(first('Taxi'),'abc-flex-taxi');
 assert.equal(first('VHS'),'abc-vhs');
 assert.equal(first('Altkleider'),'abc-altglas');
 assert.equal(first('Hundesteuer'),'abc-hunde');
 assert.equal(first('Kindergarten'),'abc-kitas');
 assert.equal(first('Pflegeheim'),'abc-pflege');
 const urls=directoryLinkURLs(abc.items.flatMap(x=>x.links.map(l=>({sourceURL:l.url}))),{});
 assert.ok(urls.includes('https://www.vhs-vhs.de/'));
 assert.ok(fs.readFileSync(new URL('../refresh-directory-links.mjs',import.meta.url),'utf8').includes('verl-abc.json'));
});
