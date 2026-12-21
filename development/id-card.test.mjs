import test from 'node:test';
import assert from 'node:assert/strict';
import {idCardFacts,idCardCheck,idCardRequest,ID_CARD_BASELINE,ID_CARD_QUERY} from '../id-card-source.mjs';
import {wantsIdCardGuide,idCardState,ID_CARD_PAGE} from './id-card.mjs';
import {ID_CARD_URL} from '../id-card-source.mjs';
const sample=(patch={})=>({data:{dienstleistung:{id:61,leistungsname:'Personalausweis',kosten:'<ul><li><p>46,00 Euro für Personen ab 24 Jahren</p></li><li><p>27,60 Euro unter 24</p></li><li><p>10,00 Euro\u00a0vorläufiger Personalausweis</p></li><li><p>6,00 Euro Fototerminal</p></li></ul>',unterlagen:'<ul><li><p>den alten Personalausweis oder Reisepass</p></li></ul>',voraussetzungen:'<ul><li>Deutsche(r)</li></ul>',bearbeitungsdauer:'<p>ca. 2 Wochen</p>',terminvorlagen:{edges:[]},...patch}}});
test('Personalausweis: Abfrage liest nur Sachangaben, keine Mitarbeiterdaten',()=>{
 assert.doesNotMatch(ID_CARD_QUERY,/mitarbeiter|email|telefon|vorname|nachname/i);
 const body=JSON.parse(idCardRequest().body);assert.equal(body.variables.id,61);
});
test('Personalausweis: Gebühren, Dauer und Online-Termin werden erkannt',()=>{
 const f=idCardFacts(JSON.stringify(sample()));
 assert.deepEqual(f.fees,ID_CARD_BASELINE.fees);
 assert.equal(f.duration,'ca. 2 Wochen');
 assert.equal(f.onlineBooking,false);
 assert.match(f.fingerprint,/^[0-9a-f]{20}$/);
});
test('Personalausweis: geänderte Angaben werden gemeldet, falsche Antworten abgelehnt',()=>{
 const changed=idCardCheck(sample({kosten:'<p>50,00 Euro</p>'}),'2026-12-22T10:00:00Z');
 assert.equal(changed.status,'changed');assert.equal(changed.factsChanged,true);assert.equal(changed.sourceURL,ID_CARD_URL);
 assert.equal(idCardCheck(sample({terminvorlagen:{edges:[{node:{id:1}}]}})).onlineBooking,true);
 assert.throws(()=>idCardFacts(sample({id:44,leistungsname:'Reisepass'})));
 assert.throws(()=>idCardFacts({data:{dienstleistung:null}}));
 assert.throws(()=>idCardFacts(sample({unterlagen:''})));
});
test('Personalausweis: App-Link zeigt auf dieselbe Stadtseite wie die Prüfung',()=>{assert.equal(ID_CARD_PAGE,ID_CARD_URL);});
test('Personalausweis: Checkliste erscheint nur bei passenden Suchbegriffen',()=>{
 for(const q of ['Personalausweis','perso','Ausweis','ausweis verloren','Personalausweis beantragen','удостоверение личности','ID card','Kimlik kartı'])assert.equal(wantsIdCardGuide(q),true,q);
 for(const q of ['Bibliotheksausweis','Schwerbehindertenausweis','Führerschein','Reisepass','Person','Persönlich','Bus','Ausweis der Bibliothek'])assert.equal(wantsIdCardGuide(q),false,q);
});
test('Personalausweis: Abgleichstatus ist ehrlich',()=>{
 const now=Date.parse('2026-12-22T12:00:00Z');
 assert.equal(idCardState(undefined,now).kind,'unchecked');
 assert.equal(idCardState({status:'same',checkedAt:'2026-12-22T08:00:00Z'},now).kind,'ok');
 assert.equal(idCardState({status:'same',checkedAt:'2026-12-18T08:00:00Z'},now).kind,'stale');
 assert.equal(idCardState({status:'changed',checkedAt:'2026-12-22T08:00:00Z'},now).kind,'changed');
});
