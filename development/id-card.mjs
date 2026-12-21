// Personalausweis-Checkliste: wann sie in der Suche erscheint und wie der Abgleich mit der Stadtseite angezeigt wird.
export const ID_CARD_PAGE='https://www.verl.de/serviceportal?ansicht=dienstleistung&eintrag=61';
export const ID_CARD_ADOPTED='2026-12-21';
const clean=s=>String(s||'').toLocaleLowerCase('de').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/[^a-z0-9а-яё\u0600-\u06ff ]+/g,' ').replace(/\s+/g,' ').trim();
// Andere Ausweise (Bibliothek, Schwerbehinderung, Parken, Führerschein …) sind nicht gemeint.
const OTHER_CARD=/(bibliotheks|leser|schwerbehinderten|behinderten|park|anwohnerpark|fuhrer|schuler|studenten|dienst|mitarbeiter|bahn|fischerei|jagd|vereins|ehrenamts|julei)ausweis|ausweis (der|fur die) bibliothek|open library/;
export function wantsIdCardGuide(query){
 const q=clean(query);
 if(q.length<4||OTHER_CARD.test(q))return false;
 return /(^| )(perso|personalausweis\w*|personal ausweis|ausweis|ausweise|ausweis beantragen|ausweis verlangern|ausweis verloren|ausweis abgelaufen|id card|identity card|kimlik( karti)?|удостоверени\S* личности|بطاقة الهوية)( |$)/.test(q)||/personalausweis/.test(q);
}
// ok: abgeglichen und unverändert · changed: Stadt hat die Angaben geändert · stale: Abgleich älter als 3 Tage · unchecked: noch kein Abgleich
export function idCardState(check,now=Date.now()){
 if(!check?.checkedAt)return {kind:'unchecked',checkedAt:''};
 if(check.status==='changed')return {kind:'changed',checkedAt:check.checkedAt,factsChanged:!!check.factsChanged,onlineBooking:!!check.onlineBooking};
 const age=now-Date.parse(check.checkedAt);
 return {kind:age>3*86400000?'stale':'ok',checkedAt:check.checkedAt,onlineBooking:!!check.onlineBooking};
}
