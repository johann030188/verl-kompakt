import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {FOOD_CATEGORIES,FOOD_GROUP,directoryHomepage,directoryMailOptions,findDirectoryPlaces,openingDirectory,safeDirectoryURL,telephoneHref} from './opening-directory.mjs';

const read = id => JSON.parse(readFileSync(new URL('../'+id+'.json',import.meta.url)));
const directory = openingDirectory(read('opening-hours'),read('restaurants'));
const byId=id=>directory.find(item=>item.id===id);

test('only directly confirmed numbers expose a valid telephone URI',()=>{
 assert.equal(byId('proarbeit-secondhand-verl').callHref,'tel:052467029715');
 assert.equal(byId('super-schnaeppchen-verl').callHref,null);
 assert.equal(byId('huehnerstall').callHref,null);
 assert.equal(telephoneHref('+49 (5246) 930800'),'tel:+495246930800');
 for (const bad of ['','javascript:123456','05246 12345;ext=2','123','foo1234567','+123+4567']) assert.equal(telephoneHref(bad),null,bad);
});
test('native Mail, Gmail and Outlook links use the same validated UTF-8 encoded recipient',()=>{
 const links=directoryMailOptions('team+anfrage@example.de');
 assert.equal(links.app,'mailto:team%2Banfrage@example.de');
 assert.equal(new URL(links.gmail).searchParams.get('to'),'team+anfrage@example.de');
 assert.equal(new URL(links.outlook).searchParams.get('to'),'team+anfrage@example.de');
 assert.equal(directoryMailOptions('a@b.de?cc=another@example.de'),null);
 assert.equal(directoryMailOptions('a@b.de\nBcc: other@example.de'),null);
});
test('homepages do not replace exact official contacts or pretend third-party mentions are homepages',()=>{
 assert.equal(byId('moebel-beckhoff-verl').homepageURL,'https://moebel-beckhoff.de/');
 assert.equal(byId('moebel-beckhoff-verl').sourceURL,'https://moebel-beckhoff.de/kontakt/');
 assert.equal(byId('lvm-bischoff-verl').homepageURL,'https://agentur.lvm.de/bischoff/1');
 assert.equal(byId('haus-ohlmeyer-feiern').homepageURL,'https://www.haus-ohlmeyer.de/');
 assert.equal(byId('huehnerstall').homepageURL,'https://buergerverein-bornholte.de/');
 assert.equal(byId('super-schnaeppchen-verl').homepageURL,null);
 assert.equal(byId('venezia-verl').homepageURL,null);
 assert.equal(byId('hausarzt-menze').homepageURL,null);
 assert.equal(safeDirectoryURL('https://bad@site.invalid/x'),null);
 assert.equal(safeDirectoryURL('http://site.invalid/'),null);
 assert.equal(directoryHomepage({id:'unverified',sourceURL:'https://example.com/some/potentially/shared-profile'}),null);
});
test('the unified food directory includes all food categories and keeps core restaurant data',()=>{
 const food=findDirectoryPlaces(directory,{group:FOOD_GROUP});
 assert.ok(food.length>10);
 for (const category of FOOD_CATEGORIES) assert.ok(food.some(item=>item.category===category),category);
 assert.ok(food.every(item=>FOOD_CATEGORIES.includes(item.category)));
 assert.ok(findDirectoryPlaces(directory,{group:FOOD_GROUP,query:'Schumacher'}).some(item=>item.id==='schumacher-cafe-verl'));
 const a=food.find(item=>item.id==='boettes-holzsteinofen');
 assert.equal(a.menuURL,'https://www.xn--bttes-jua.de/menus');
 assert.ok(a.bookingURL);
 assert.equal(a.pickup.available,true);
 assert.equal(a.delivery.available,null);
});
