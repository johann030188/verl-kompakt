import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fitsAge,filterOffers,familyCalendar,matchesAges,offerAgeRange,readFamilyProfile} from './family-utils.mjs';
const live=JSON.parse(readFileSync(new URL('../live.json',import.meta.url)));
const offers=[...(live.droste?.offers||[]),...(live.tvSports?.offers||[]),...(live.tvCourses?.offers||[])];
const today='2026-12-17';

test('Familie: ohne gespeicherte Auswahl gibt es keine feste Altersvorgabe',()=>{
 assert.deepEqual(readFamilyProfile(null),[]);
 assert.deepEqual(readFamilyProfile('kaputt'),[]);
 const all=filterOffers(offers,{today}),neutral=filterOffers(offers,{ages:[],today});
 assert.equal(neutral.length,all.length);
 assert.equal(all.length,offers.filter(o=>filterOffers([o],{today}).length).length);
 assert.ok(all.length>filterOffers(offers,{ages:[7,10],today}).length,'Ohne Auswahl müssen mehr Angebote sichtbar sein als mit 7 oder 10 Jahren');
});

test('Familie: eine früher gespeicherte Auswahl {age1,age2} bleibt erhalten',()=>{
 assert.deepEqual(readFamilyProfile('{"age1":8,"age2":12}'),[8,12]);
 assert.deepEqual(readFamilyProfile('{"age1":9,"age2":9}'),[9]);
 assert.deepEqual(readFamilyProfile('{"ages":[3,14,99,-1,"x"]}'),[3,14]);
 assert.deepEqual(readFamilyProfile('{"ages":[]}'),[]);
});

test('Familie: Altersgruppen werden aus den veröffentlichten Angaben gelesen',()=>{
 assert.deepEqual(offerAgeRange({title:'Vorschulturnen',minAge:4,maxAge:7}),[4,7]);
 assert.ok(fitsAge({title:'Vorschulturnen',minAge:4,maxAge:7},5),'Vorschulturnen passt für 5 Jahre');
 assert.ok(fitsAge({title:'Babysitterkurs mit Zertifikat',minAge:13},14),'Babysitterkurs passt für Jugendliche');
 assert.ok(!fitsAge({title:'Babysitterkurs mit Zertifikat',minAge:13},10));
 assert.deepEqual(offerAgeRange({title:'Sommerspiele XL',ageLabel:'1. bis 6. Klasse'}),[6,12]);
 assert.deepEqual(offerAgeRange({title:'Backkurs',schoolGroup:'primary',ageLabel:'Grundschulkinder'}),[6,10]);
 assert.deepEqual(offerAgeRange({title:'Waldzeit',ageLabel:'Familien mit Kindern jeden Alters'}),[0,17]);
 assert.equal(offerAgeRange({title:'Ohne Angabe'}),null);
 assert.ok(!fitsAge({title:'Ohne Angabe'},8),'Ohne belegte Altersgruppe kein Alterstreffer');
});

test('Familie: mehrere Kinder – mindestens eines, alle gemeinsam oder nur ein Alter',()=>{
 const o={title:'Leichtathletik',minAge:6,maxAge:9};
 assert.ok(matchesAges(o,[8,12],'either'));
 assert.ok(!matchesAges(o,[8,12],'all'));
 assert.ok(!matchesAges(o,[8,12],'age:12'));
 assert.ok(matchesAges(o,[8,12],'age:8'));
 assert.ok(matchesAges(o,[8,12],'age:5'),'Ein nicht mehr ausgewähltes Alter fällt auf „mindestens ein Kind“ zurück');
});

test('Familienkalender: Familientermine für Kleinkinder nur ausblenden, wenn ausschließlich ältere Kinder gewählt sind',()=>{
 const data={events:[{id:'e1',title:'Krabbelgruppe im Advent',date:'2026-12-20',category:'Familie',url:'https://www.verl.de/'}]};
 assert.equal(familyCalendar(data,today).length,1);
 assert.equal(familyCalendar(data,today,[2,9]).length,1);
 assert.equal(familyCalendar(data,today,[8,12]).length,0);
});
