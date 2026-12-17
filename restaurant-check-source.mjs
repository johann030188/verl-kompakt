// Abgleich der Restaurantzeiten (restaurants.json) mit den Restaurantseiten.
// Wochenpläne werden nur nach einer Prüfung von Hand eingetragen. Dabei wird der Fingerabdruck des
// Zeiten-Abschnitts der Restaurantseite gespeichert (hoursCheck.fingerprint). Der stündliche Ablauf
// fragt jede Seite höchstens alle RECHECK_HOURS Stunden an:
// - Abschnitt unverändert  → der Prüfstand (checkedAt) wird bestätigt.
// - Abschnitt geändert     → status 'changed': die App zeigt sofort „Aktuellen Stand bitte prüfen“,
//                            bis jemand die neuen Zeiten prüft und den Fingerabdruck übernimmt.
// - Seite nicht abrufbar   → kein neuer Prüfstand; nach 72 Stunden zeigt die App den Hinweis.
// - Noch kein Fingerabdruck → nur ein Vorschlag (candidate) zur Prüfung, kein neuer Prüfstand.
import {createHash} from 'node:crypto';
import {getText} from './sources.mjs';

export const RECHECK_HOURS=12;
const ENTITIES={amp:'&',nbsp:' ',quot:'"',apos:"'",lt:'<',gt:'>',ndash:'–',mdash:'—',auml:'ä',ouml:'ö',uuml:'ü',Auml:'Ä',Ouml:'Ö',Uuml:'Ü',szlig:'ß'};
export function pageText(html=''){
 return String(html)
  .replace(/<!--[\s\S]*?-->/g,' ')
  .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi,' ')
  .replace(/<[^>]+>/g,' ')
  .replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)))
  .replace(/&([a-z]+);/gi,(m,n)=>ENTITIES[n]??m)
  .replace(/\s+/g,' ').trim();
}
// Nur Wochentage, Uhrzeiten und Schließ-/Anfragehinweise in der Nähe von Zeitangaben zählen.
// Andere Textänderungen (Speisen, Neuigkeiten ohne Zeitbezug) lösen keinen Hinweis aus.
const ANCHOR=/öffnungszeit|ruhetag|geöffnet|geschlossen|warme küche|küchenzeit/gi;
const TOKEN=/\b(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|feiertag)(?:s|e|en)?\b|\b(?:mo|di|mi|do|fr|sa|so)\b\.?|\bruhetag\b|\bgeschlossen\b|\banfrage\b|(?<![\d.:])\d{1,2}(?:[.:]\d{2})?\s*uhr\b|(?<![\d.:])\d{1,2}[.:]\d{2}(?!\d)|(?<![\d.:])\d{1,2}(?=\s*[-–]\s*\d{1,2}(?:[.:]\d{2})?\s*uhr)/giu;
const DAY={mo:'montag',di:'dienstag',mi:'mittwoch',do:'donnerstag',fr:'freitag',sa:'samstag',so:'sonntag'};
function normalizeToken(raw){
 const t=raw.toLowerCase().replace(/\.$/,'');
 if(DAY[t])return DAY[t];
 const day=t.match(/^(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|feiertag)/);if(day)return day[1];
 const time=t.match(/^(\d{1,2})(?:[.:](\d{2}))?(?:\s*uhr)?$/);
 if(time)return time[1].padStart(2,'0')+':'+(time[2]||'00');
 return t;
}
export function hoursTokens(html){
 const text=pageText(html),windows=[];
 for(const m of text.matchAll(ANCHOR)){
  const start=Math.max(0,m.index-120),end=Math.min(text.length,m.index+m[0].length+400);
  const last=windows.at(-1);
  if(last&&start<=last[1])last[1]=Math.max(last[1],end);else windows.push([start,end]);
 }
 const tokens=windows.flatMap(([a,b])=>[...text.slice(a,b).matchAll(TOKEN)].map(m=>normalizeToken(m[0])));
 return tokens.join(' ');
}
export function hoursFingerprint(html){
 const tokens=hoursTokens(html);
 if(!/\d{2}:\d{2}/.test(tokens))throw new Error('Kein Zeiten-Abschnitt auf der Restaurantseite erkennbar');
 return {hash:createHash('sha256').update(tokens).digest('hex').slice(0,20),tokens:tokens.slice(0,1500)};
}
export function dueForCheck(item,now=new Date()){
 const last=Date.parse(item?.hoursCheck?.lastRunAt||'');
 return !Number.isFinite(last)||now.getTime()-last>=RECHECK_HOURS*3600000;
}
export function nextRestaurantItem(item,result,now=new Date()){
 const at=now.toISOString(),previous=item.hoursCheck||{},check={...previous,lastRunAt:at};
 delete check.error;
 const next={...item,hoursCheck:check};
 if(result.error){check.status='error';check.error=String(result.error).slice(0,160);return next;}
 const fp=result.fingerprint;
 if(!previous.fingerprint){check.status='pending';check.candidate={hash:fp.hash,tokens:fp.tokens,seenAt:at};return next;}
 if(fp.hash===previous.fingerprint){
  check.status='same';check.confirmedAt=at;delete check.candidate;delete check.changedAt;
  next.checkedAt=at;
  if(next.status==='changed')next.status='ok';
  return next;
 }
 check.status='changed';check.changedAt=previous.changedAt||at;
 check.candidate={hash:fp.hash,tokens:fp.tokens,seenAt:previous.candidate?.hash===fp.hash?previous.candidate.seenAt:at};
 next.status='changed';
 return next;
}
export async function refreshRestaurantChecks(data,fetchText=getText,now=new Date()){
 const items=[];
 for(const item of data?.items||[]){
  const url=item.hoursCheck?.url||item.sourceURL;
  if(!dueForCheck(item,now)||!/^https:\/\//.test(url||'')){items.push(item);continue;}
  let result;
  try{result={fingerprint:hoursFingerprint(await fetchText(url))};}catch(e){result={error:e.message||String(e)};}
  items.push(nextRestaurantItem(item,result,now));
 }
 return {...data,items};
}
