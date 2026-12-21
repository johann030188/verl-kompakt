// Personalausweis-Checkliste: Die Kurzfassung in der App (development/IdCardGuide.tsx) stammt von der
// Dienstleistungsseite der Stadt Verl. Diese Prüfung liest dieselben Angaben über die öffentliche Schnittstelle
// des städtischen Serviceportals (nur Kosten, Unterlagen, Voraussetzungen, Bearbeitungsdauer und ob eine
// Online-Terminbuchung hinterlegt ist; keine Mitarbeiterdaten) und vergleicht sie mit dem übernommenen Stand.
// Antrag und Termin bleiben bei der Stadt; außer dieser Abfrage wird nichts übermittelt.
import {createHash} from 'node:crypto';
export const ID_CARD_URL='https://www.verl.de/serviceportal?ansicht=dienstleistung&eintrag=61';
export const ID_CARD_API='https://verl.optigov.app/api';
export const ID_CARD_QUERY='query Personalausweis($id:Int!){dienstleistung(id:$id){id leistungsname kosten unterlagen bearbeitungsdauer voraussetzungen terminvorlagen{edges{node{id}}}}}';
// Stand der Übernahme in die App.
export const ID_CARD_BASELINE={adoptedAt:'2026-12-21',fingerprint:'cf3ec34854c9bee47712',fees:['46,00 Euro','27,60 Euro','10,00 Euro','6,00 Euro'],duration:'ca. 2 Wochen',onlineBooking:false};
const decode=s=>s.replace(/&#(x[0-9a-f]+|\d+);/gi,(_,n)=>String.fromCodePoint(n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):+n)).replace(/&nbsp;/g,' ').replace(/&shy;/g,'').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
const plain=html=>decode(String(html||'').replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]+>/g,' ')).replace(/[\s\u00a0]+/g,' ').trim();
export function idCardRequest(){return {method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query:ID_CARD_QUERY,variables:{id:61}})};}
export function idCardFacts(response){
 const body=typeof response==='string'?JSON.parse(response):response;
 const x=body?.data?.dienstleistung;
 if(!x||x.id!==61||!/^Personalausweis$/i.test(String(x.leistungsname||'').trim()))throw new Error('Die Personalausweis-Angaben der Stadt wurden nicht erkannt');
 const parts={kosten:plain(x.kosten),unterlagen:plain(x.unterlagen),voraussetzungen:plain(x.voraussetzungen),bearbeitungsdauer:plain(x.bearbeitungsdauer)};
 if(!parts.kosten||!parts.unterlagen||!parts.bearbeitungsdauer)throw new Error('Kosten, Unterlagen oder Bearbeitungsdauer fehlen bei der Stadt');
 const fees=[...new Set(parts.kosten.match(/\d+,\d{2}\s*Euro/g)||[])].map(s=>s.replace(/\s+/g,' '));
 const onlineBooking=(x.terminvorlagen?.edges||[]).length>0;
 const fingerprint=createHash('sha256').update(JSON.stringify([parts.kosten,parts.unterlagen,parts.voraussetzungen,parts.bearbeitungsdauer,onlineBooking])).digest('hex').slice(0,20);
 return {fingerprint,fees,duration:parts.bearbeitungsdauer.slice(0,60),onlineBooking};
}
export function idCardCheck(response,now=new Date().toISOString(),baseline=ID_CARD_BASELINE){
 const facts=idCardFacts(response);
 const factsChanged=facts.fees.join('|')!==baseline.fees.join('|')||facts.duration!==baseline.duration||facts.onlineBooking!==baseline.onlineBooking;
 return {sourceURL:ID_CARD_URL,checkedAt:now,adoptedAt:baseline.adoptedAt,status:facts.fingerprint===baseline.fingerprint?'same':'changed',factsChanged,fees:facts.fees,duration:facts.duration,onlineBooking:facts.onlineBooking};
}
