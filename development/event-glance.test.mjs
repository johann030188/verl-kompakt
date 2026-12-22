import test from 'node:test';
import assert from 'node:assert/strict';
import {priceFacts,hasPriceDetails} from './event-tools.mjs';
import {courseStartEvent} from './family-utils.mjs';

test('Preis auf der Terminkarte nur aus bestätigten Angaben',()=>{
 assert.equal(priceFacts(null),null);
 assert.equal(priceFacts({free:false,regular:{}}),null,'ohne Beträge kein Preis');
 assert.deepEqual(priceFacts({free:true}),[['Eintritt frei','']]);
 assert.deepEqual(priceFacts({regular:{adultEUR:12,childEUR:0}}),[['Erwachsene','12 €'],['Kinder','frei']]);
 assert.deepEqual(priceFacts({regular:{adultEUR:7.5,familyEUR:20}}),[['Erwachsene','7,50 €'],['Familie','20 €']]);
 assert.equal(priceFacts({regular:{adultEUR:-1,childEUR:'5'}}),null,'ungültige Werte werden nicht gezeigt');
});

const course={id:'c1',title:'Spieletreff',provider:'TV Verl',startDate:'2027-01-12',weekday:'Dienstag',weekly:[{weekday:'Dienstag',from:'16:00',to:'17:00',location:'Turnhalle'}],location:'Turnhalle',sourceURL:'https://tv-verl.de/x',bookingStatus:'provider-check'};
test('Kursstart als Kalendereintrag: nur bestätigter erster Termin, Uhrzeit nur bei passendem Wochentag',()=>{
 assert.deepEqual(courseStartEvent(course,'2026-12-17'),{id:'c1-start',title:'Spieletreff – Kursstart',date:'2027-01-12',time:'16:00',endTime:'17:00',location:'Turnhalle',url:'https://tv-verl.de/x',sourceURL:'https://tv-verl.de/x',source:'TV Verl'});
 assert.equal(courseStartEvent({...course,weekly:[{weekday:'Mittwoch',from:'16:00',to:'17:00'}]},'2026-12-17').time,'','abweichender Wochentag: ganztägig statt geratener Uhrzeit');
 assert.equal(courseStartEvent({...course,weekly:[{weekday:'Dienstag',from:'16:00',to:'17:00'},{weekday:'Donnerstag',from:'16:00',to:'17:00'}]},'2026-12-17').time,'','mehrere Zeiten: ganztägig');
 assert.equal(courseStartEvent(course,'2027-01-13'),null,'bereits gestartet');
 assert.equal(courseStartEvent({...course,startDate:null},'2026-12-17'),null,'Vereinstraining ohne Startdatum');
 assert.equal(courseStartEvent({...course,bookingStatus:'canceled'},'2026-12-17'),null);
});

test('Preisdetails: belegter Eintritt im Hinweistext und Tarifvarianten bleiben erreichbar, unbekannte Preise verborgen',()=>{
 assert.equal(hasPriceDetails(null),false);
 assert.equal(hasPriceDetails({free:null,regular:{adultEUR:null,note:'Keine Preise veröffentlicht.'}}),false);
 assert.equal(hasPriceDetails({free:false,regular:{adultEUR:null,note:'5 Euro pro Karte, keine getrennten Tarife.'}}),true);
 assert.equal(hasPriceDetails({free:true}),true);
 assert.equal(hasPriceDetails({regular:{adultEUR:12}}),true);
 assert.equal(hasPriceDetails({variants:[{id:'one',adultEUR:12}]}),true);
 assert.equal(hasPriceDetails({regular:{variants:[{id:'one',regular:{adultEUR:12}}]}}),true);
 assert.equal(hasPriceDetails({variants:[{id:'unknown',adultEUR:null}]}),false);
});
