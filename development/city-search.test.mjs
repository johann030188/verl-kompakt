import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {rankTopics} from './city-search.mjs';
import {publicLive} from '../public-data-policy.mjs';
import {searchApp} from './app-search.mjs';
const page=(title,path)=>({id:'page-'+path,title,kind:'page',url:'https://www.verl.de/'+path+'.html'});
const service=(title,id)=>({id:'service-'+id,title,kind:'service',url:'https://www.verl.de/serviceportal?ansicht=dienstleistung&eintrag='+id});
const topics=[page('Notfallnummern','service/hilfe-im-notfall/notfallnummern'),page('Ärztinnen und Ärzte in Verl','wohnen-leben/gesundheit/aerztinnen-und-aerzte-in-verl'),page('Altglas & Altkleider','service/abfallentsorgung/altglas-altkleider'),
 page('flex mein ÖPNV taxi','stadt-zukunft/mobilitaet/flex-mein-oepnv-taxi'),page('Volkshochschule','wohnen-leben/bildung/volkshochschule'),page('Ladesäulen für E-Fahrzeuge','stadt-zukunft/mobilitaet/ladesaeulen-fuer-e-fahrzeuge'),
 page('Gartenabfälle','service/abfallentsorgung/gartenabfaelle'),page('Vereine','freizeit-kultur/vereine'),page('Ortsheimatpfleger','stadt-zukunft/ortsheimatpfleger'),
 service('Hunde | Anmeldung, Abmeldung und Hundesteuer',1),service('Bestattung',2),service('Eheschließung',3),service('Elektronischer Identitätsnachweis',4),service('Terminvereinbarung',5),service('Personalausweis',7),
 service('Pflegekinderwesen | Verbleiben eines Kindes bei Pflegeperson',8),service('Spielhallen',9),service('Pfandleihgewerbe',10)];
const first=q=>rankTopics(q,topics)[0]?.title;
test('everyday words find the matching city page',()=>{
 assert.equal(first('Notdienst'),'Notfallnummern');
 assert.equal(first('Hausarzt'),'Ärztinnen und Ärzte in Verl');
 assert.equal(first('Glascontainer'),'Altglas & Altkleider');
 assert.equal(first('Taxi'),'flex mein ÖPNV taxi');
 assert.equal(first('VHS'),'Volkshochschule');
 assert.equal(first('Ladesäule'),'Ladesäulen für E-Fahrzeuge');
 assert.equal(first('Laub'),'Gartenabfälle');
 assert.equal(first('Hundesteuer'),'Hunde | Anmeldung, Abmeldung und Hundesteuer');
 assert.equal(first('Friedhof'),'Bestattung');
});
test('short words and word fragments do not produce unrelated city topics',()=>{
 assert.deepEqual(rankTopics('SC Verl',topics),[]);
 assert.deepEqual(rankTopics('Personalausweis',topics).map(r=>r.title),['Personalausweis']);
 assert.equal(first('Verein'),'Vereine');
 assert.ok(rankTopics('Verein',topics).findIndex(r=>r.title==='Terminvereinbarung')!==0);
});
test('the public data keeps a curated selection of everyday city topics',()=>{
 const d=publicLive({citySearch:{topics,checkedAt:'2026-12-17T18:00:00Z'}});
 const titles=d.citySearch.topics.map(t=>t.title);
 for(const t of ['Notfallnummern','Ärztinnen und Ärzte in Verl','Altglas & Altkleider','flex mein ÖPNV taxi','Volkshochschule','Hunde | Anmeldung, Abmeldung und Hundesteuer','Personalausweis'])assert.ok(titles.includes(t),t);
 for(const t of ['Spielhallen','Pfandleihgewerbe','Ortsheimatpfleger'])assert.ok(!titles.includes(t),t);
});
test('emergency departments and further emergency numbers are found in the app search',()=>{
 const familyGuide=JSON.parse(fs.readFileSync(new URL('../family-guide.json',import.meta.url)));
 const hits=q=>searchApp(q,{familyGuide},'2026-12-17').map(r=>r.id);
 assert.ok(hits('Notaufnahme').includes('notaufnahme-klinikum-guetersloh'));
 assert.ok(hits('Krankenhaus').includes('notaufnahme-sankt-elisabeth-hospital'));
 assert.equal(hits('Giftnotruf')[0],'giftnotruf-bonn');
 assert.ok(hits('Störungsdienst').includes('weitere-notfallnummern'));
 for(const x of familyGuide.help){assert.match(x.sourceURL,/^https:\/\//,x.id);assert.ok(Date.parse(x.checkedAt),x.id);}
});
