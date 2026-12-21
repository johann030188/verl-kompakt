import {PUBLIC_WASTE_FORMAT,parsePublicWaste} from './development/waste-directory.mjs';
import fs from 'node:fs';
// Eigene, belegte Kurzinfos zu einzelnen Meldungen (news-editorial.json), auch mit „Warum für Verl“ bei Meldungen von außerhalb.
const EDITORIAL=(()=>{try{return JSON.parse(fs.readFileSync(new URL('./news-editorial.json',import.meta.url),'utf8')).items||{}}catch{return {}}})();
const httpsURL=value=>{try{const u=new URL(value);return u.protocol==='https:'?u.href:null}catch{return null}};
const POLICE_ORIGIN='https://www.presseportal.de';
const SAFE_POLICE_PATH=/^\/blaulicht\/pm\/23127\/\d+$/;
const PERSONAL_POLICE=/vermisst|fahndung|\bfoto|\blichtbild|\bidenti[tf]|minderjährig|\bkind(?:er|es)?\b|\bjugendlich|\d+[- ]jährig/i;
const EDITORIAL_SENSITIVE=/\bvermisst|fahndung|\bverletz|\bunfall|\bfestnahm|\bdurchsuch|\bverdächtig|\bmissbrauch|\bgestorb|\bgetötet|\btödlich/i;
const TOPIC_BY_ID=Object.freeze({
 'verl-haferkamp-regenwasserkanal-fertig-20261201': 'Der Regenwasserkanal ist fertig. Für den Bereich zwischen Hausnummer 11 und 15 sind Asphaltarbeiten in Kalenderwoche 51 vorgesehen.',
});
const TOPICS=[
 [/kaunitz.*gartenabfall/i,'Kaunitz hat am 7. Dezember zusätzlich von 14 bis 17 Uhr geöffnet. Kostenloses Laub kann dort noch bis einschließlich 18. Dezember abgegeben werden.'],
 [/bibliothek.*weihnachten/i,'Das Bibliotheksteam pausiert vom 24. Dezember bis 3. Januar. Mit freigeschaltetem Ausweis ist Selbstbedienung vom 25. bis 30. Dezember und 1. bis 3. Januar jeweils von 8 bis 20 Uhr möglich.'],
 [/hobbymarkt in kaunitz/i,'Der Hobbymarkt ist am 5. Dezember in Kaunitz angekündigt. Die Stadt verlinkt weitere Angaben.'],
 [/mit.*stellungnahmen|stellungnahmen zu neuen gewerbeflächen/i,'Für das Verler Vorhaben zur Flächenplanung in Sürenheide sind Stellungnahmen bis zum 18. Dezember möglich.'],
];
const validDate=value=>/^\d{4}-\d{2}-\d{2}/.test(String(value||''))&&Number.isFinite(Date.parse(value));
export function publicArticles(input=[]){
 return input.flatMap(a=>{
  if(!a?.id||!a.title||!a.source||!validDate(a.publishedAt))return [];
  let url;try{url=new URL(a.sourceURL)}catch{return []}
  if(url.protocol!=='https:'||url.username||url.password||url.origin===POLICE_ORIGIN||/polizei|staatsanwaltschaft/i.test(a.source)||EDITORIAL_SENSITIVE.test(a.title))return [];
  const editorial=EDITORIAL[a.id];
  const original=TOPIC_BY_ID[a.id]||(typeof editorial?.summary==='string'&&editorial.summary.trim()?editorial.summary.trim():undefined)||(a.source==='Stadt Verl'||a.source==='Bibliothek Verl'?TOPICS.find(([match])=>match.test(a.title))?.[1]:undefined);
  const summary=typeof original==='string'?original:'Weitere Informationen stehen beim verlinkten Anbieter.';
  const {id,category,source,publishedAt,checkedAt}=a;
  // Überschrift nur ersetzen, wenn die Quelle eine Angabe im Titel nicht trägt (z. B. Zahl berichtigt).
  const title=typeof editorial?.title==='string'&&editorial.title.trim()?editorial.title.trim():a.title;
  const row={id,title,category,source,sourceURL:url.href,publishedAt,checkedAt,kind:original?'editorial-fact':'source-link',summary,paragraphs:[summary]};
  // Warum für Verl: nur zusammen mit einer eigenen Kurzinfo; Beleg-Link nur als https.
  if(original&&typeof editorial?.relevance==='string'&&editorial.relevance.trim()){row.relevance=editorial.relevance.trim();const proof=httpsURL(editorial.relevanceURL);if(proof)row.relevanceURL=proof;}
  return [row];
 });
}
export function policeTopic(title){
 const value=String(title||'');if(PERSONAL_POLICE.test(value))return null;
 // Neutral labels only; never carry over an original headline or incident details.
 if(/\b(?:firmen|betriebs)einbr(?:uch|üche)\b/i.test(value))return 'Firmeneinbruch in Verl';
 if(/\beinbr(?:uch|üche)\b/i.test(value)){
  if(/\bweihnachtsmarkt(?:stand|stände)?\b/i.test(value))return 'Einbruch an einem Weihnachtsmarktstand in Verl';
  return 'Einbruch in Verl';
 }
 if(/\bunfall|\bverkehrsunfall|\bunfallflucht/i.test(value))return 'Verkehrsmeldung aus Verl';
 if(/\bdiebstahl/i.test(value))return 'Diebstahl in Verl';
 if(/\bfahrradprüfung|\bradfahrprüfung/i.test(value))return 'Verkehrsprävention in Verl';
 return /^Polizeimeldung aus Verl$/.test(value)?value:null;
}
export function publicPoliceRows(input=[],now=Date.now()){
 const min=now-14*86400000, items=new Map();
 for(const a of input){
  let u;try{u=new URL(a?.sourceURL)}catch{continue}
  if(u.origin!==POLICE_ORIGIN||!SAFE_POLICE_PATH.test(u.pathname)||!validDate(a.publishedAt)||Date.parse(a.publishedAt)<min)continue;
  const title=policeTopic(a.title)||(['Verkehrsmeldung aus Verl','Verkehrsprävention in Verl'].includes(a.title)?a.title:null);if(!title)continue;
  const id='police-'+u.pathname.split('/').at(-1);
  // The press office posted identical Chromstraße notices under two IDs.
  if(id==='police-6396420')continue;
  items.set(id,{id,title,source:'Polizei Gütersloh / Presseportal',sourceURL:u.origin+u.pathname,publishedAt:a.publishedAt,checkedAt:a.checkedAt,place:'Verl',kind:'source-note',paragraphs:[]});
 }
 return [...items.values()].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)).slice(0,20);
}
// A curated selection of everyday city topics, linked to the city's own pages. It is not a copy of the full service catalogue.
const CORE_SERVICE=/terminvereinbarung|bücher|bibliothek|bürger(?:büro|service)|personalausweis|reisepass|identitätsnachweis|anmeldung einer wohnung|ummeldung|wohnsitz|meldebescheinigung|sperrmüll|abfuhr|mängel|fundbüro|abfall|wertstoffhof|altglas|tonne|restmüll|kompost|gartenabfälle|sondermüll|wilder müll|straßenreinigung|räum- und streupflicht|straßenbeleuchtung|straßenschaden|rathaus|hallenbad|freibad|bäder|schwimmabzeichen|öffnungszeiten|schulen|schulanmeldung|kindertageseinrichtung|kindertagespflege|kitas|elternbeiträge|elterngeld|frühe hilfen|erziehungsberatung|infos für familien|angebote für (?:kinder|jugendliche)|bildungs- und teilhabe|unterhaltsvorschuss|notfall|krisensituation|gesundheit|apotheke|ärztinnen|suchtberatung|patientenverfügung|\bpflege|demenz|älter werden|seniorenwegweiser|schwerbehindert|parkausweis|menschen mit behinderung|leichte sprache|soziale hilfen|grundsicherung|wohnberechtigungsschein|wohnhilfen|neubürger|migrant|hunde|bestattung|sterbefall|geburt|eheschließung|heiraten|führerschein|führungszeugnis|kraftfahrzeuge|ladesäulen|flex mein|bus und bahn|mitfahrbänke|volkshochschule|vereine|ehrenamt|sportstätten|freizeitanlagen|rad- und wandertouren|sehenswürdigkeiten|wohnmobil|wlan|beratungszentrum|schiedsstelle|wahlen|ratsinformationssystem|stellenangebote|veranstaltungen|osterfeuer|grundsteuer|bauanträge|mietspiegel|fernwärme/i;
export const CITY_TOPIC_LIMIT=140;
export function publicLive(data,now=Date.now()){
 const d={...data};delete d.material;
 d.history=[];d.streets=[];d.waste=[];
 if(Array.isArray(d.events))d.events=d.events.filter(e=>Date.parse(e.date)>=now-86400000).slice(0,24);
 if(d.sports)d.sports={...d.sports,standings:(d.sports.standings||[]).filter(s=>s.team==='SC Verl'),matches:(d.sports.matches||[]).filter(m=>Date.parse(m.date)>=now-10*86400000).slice(0,6)};
 if(d.citySearch){
  const {sourceURL,searchURL,checkedAt}=d.citySearch;
  d.citySearch={sourceURL,searchURL,checkedAt,topics:(d.citySearch.topics||[]).filter(t=>CORE_SERVICE.test(t.title)).slice(0,CITY_TOPIC_LIMIT)};
 }
 if(d.police){const {sourceURL,checkedAt,partial}=d.police;d.police={sourceURL,checkedAt,partial,items:publicPoliceRows(d.police.items,now)};}
 return d;
}

// Abfuhrbezirke und Abfallkalender der Stadt Verl für die Straßensuche (Datei abfall.json).
// Das Impressum der Stadt Verl macht die Vervielfältigung von Daten ihrer Webseite von ihrer vorherigen Zustimmung abhängig.
// Bis diese Zustimmung vorliegt, bleibt die Veröffentlichung abgeschaltet: refresh-waste.mjs schreibt dann keine Datei
// und entfernt eine vorhandene. Erst nach Zustimmung (mit Datum im README vermerken) auf true setzen.
export const WASTE_DIRECTORY_PUBLIC=false;
const WASTE_TYPE={'Restmüll':'Restmüll',Bio:'Biotonne',Biotonne:'Biotonne',Papier:'Papiertonne',Papiertonne:'Papiertonne','Gelbe Tonne':'Gelbe Tonne'};
const berlinDay=now=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now));
export function publicWaste(streets=[],dates=[],{now=Date.now(),sourceURL,streetsURL}={}){
 const today=berlinDay(now);
 const rows=[...new Map(streets.filter(s=>typeof s?.name==='string'&&s.name.trim()&&Number.isInteger(s.district)).map(s=>[s.name.trim()+'|'+s.district,{name:s.name.trim(),district:s.district}])).values()];
 if(rows.length<300)throw new Error('Straßenverzeichnis der Stadt unvollständig ('+rows.length+' Zeilen)');
 const kept=new Map();
 for(const d of dates){
  const type=WASTE_TYPE[d?.type];if(!type||typeof d.date!=='string'||d.date<today)continue;
  const item={date:d.date,district:d.district,type,extra:!!d.extra&&type==='Restmüll'},key=[item.date,item.district,type].join('|'),old=kept.get(key);
  if(!old||old.extra&&!item.extra)kept.set(key,item);
 }
 const list=[...kept.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.district-b.district||a.type.localeCompare(b.type));
 const out={format:PUBLIC_WASTE_FORMAT,sourceURL,streetsURL,checkedAt:new Date(now).toISOString(),through:list.at(-1)?.date,streets:rows,dates:list};
 parsePublicWaste(out);
 return out;
}
