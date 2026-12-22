import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {findDirectoryPlaces,openingDirectory,routeURL,websiteURL} from './opening-directory.mjs';
const read=name=>JSON.parse(fs.readFileSync(new URL('../'+name,import.meta.url),'utf8'));
const rows=openingDirectory(read('opening-hours.json'),read('restaurants.json'));
const byId=id=>rows.find(x=>x.id===id);

test('Website: Filialseite vor allgemeiner Startseite, Stadteintrag zählt nicht als Website',()=>{
 assert.equal(byId('lidl-verl-westring').websiteURL,'https://www.lidl.de/s/de-DE/filialen/verl/westring-11/');
 assert.equal(byId('schumacher-cafe-verl').websiteURL,'https://www.schumachers-backstube.de/filialen/cafe-verl');
 assert.equal(byId('zweirad-heier-verl').websiteURL,'http://zweirad-heier.de/');
 assert.equal(byId('menning-verl').websiteURL,null);
 assert.match(byId('menning-verl').sourceURL,/^https:\/\/www\.verl\.de\//);
 assert.equal(websiteURL({id:'x',website:'javascript:alert(1)'}),null);
});
test('Route: nur mit eindeutigem Ziel, volle Adresse, ohne Google-API',()=>{
 assert.equal(byId('zweirad-heier-verl').routeURL,'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent('Gütersloher Straße 100, 33415 Verl'));
 assert.equal(byId('dhl-verl-finder').routeURL,null);
 assert.equal(routeURL({address:'Verl · Ort nach Absprache'}),null);
 assert.ok(byId('gartenabfallannahme-marienstrasse').routeURL);
});
test('Neue Einträge sind in ihren Gruppen und über Alltagswörter auffindbar',()=>{
 const titles=group=>findDirectoryPlaces(rows,{group}).map(x=>x.title);
 assert.deepEqual(titles('Fahrschulen'),['Fahrschule Riewenherm · Kaunitz','Fahrschule Riewenherm · Verl']);
 assert.equal(titles('Massage').length,2);
 assert.ok(!titles('Physiotherapie').some(t=>/Massage/.test(t)));
 assert.ok(titles('Kneipen & Clubs').includes('Déjà-Vu Club'));
 assert.ok(!titles('Restaurants').includes('Déjà-Vu Club'));
 for(const [query,id] of [['Kombi','combi-verl'],['Elektrobeckhoff','elektro-beckhoff-verl'],['Tiga','tiega-verl'],['Juwelier','meier-to-krax-verl']])
  assert.equal(findDirectoryPlaces(rows,{query})[0].id,id,query);
});
