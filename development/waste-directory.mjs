// Abfallkalender ohne Dateiimport: Straße eintippen → Vorschlag wählen → nächste Leerungen.
// Grundlage sind das Straßenverzeichnis „Abfuhrbezirke“ und der digitale Abfallkalender der Stadt Verl.
// Alles läuft im Browser; Eingaben werden nicht übertragen. Bei unklarer Zuordnung werden keine Termine geraten.
import {normalizeStreet} from './private-waste.mjs';

export const PUBLIC_WASTE_FORMAT='Verl kompakt – Abfuhrbezirke 1';
export const WASTE_TYPES=['Restmüll','Biotonne','Papiertonne','Gelbe Tonne'];
const TYPE_ALIASES={Bio:'Biotonne',Kompost:'Biotonne',Papier:'Papiertonne'};
const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;

// "Bogenstraße von Hs-Nr 113-125", "Rüschenweg Hs-Nr 145", "Muster Straße von Hs-Nr 1-115 u. 288-434", "Lindenweg von Hs-Nr 6-113c"
const RANGE_LABEL=/^(.*?)\s+(?:von\s+)?Hs\.?-?\s*Nr\.?\s*(.+)$/i;
export function parseHouseNumber(value){
 const m=String(value??'').trim().match(/^(\d{1,4})\s*([a-z]?)$/i);
 return m?{n:Number(m[1]),s:m[2].toLowerCase()}:null;
}
const cmpHouse=(a,b)=>a.n-b.n||(a.s<b.s?-1:a.s>b.s?1:0);
export function parseStreetLabel(label){
 const text=String(label||'').replace(/\s+/g,' ').trim(),m=text.match(RANGE_LABEL);
 if(!m)return {street:text,ranges:null};
 const ranges=[];
 for(const part of m[2].split(/\s*(?:,|\bu\.|\bund\b)\s*/i).filter(Boolean)){
  const r=part.match(/^(\d{1,4}\s*[a-z]?)(?:\s*[-–]\s*(\d{1,4}\s*[a-z]?))?$/i);
  const from=r&&parseHouseNumber(r[1]),to=r&&parseHouseNumber(r[2]||r[1]);
  if(!from||!to||cmpHouse(from,to)>0)return {street:m[1].trim(),ranges:[],unreadable:true};
  ranges.push({from,to});
 }
 return {street:m[1].trim(),ranges};
}
const houseText=h=>h.n+(h.s||'');
export function rangeText(r){return cmpHouse(r.from,r.to)===0?houseText(r.from):houseText(r.from)+'–'+houseText(r.to)}

// Groups the city's rows by street name. Identical duplicate rows are merged.
export function buildStreetIndex(streets=[]){
 const groups=new Map();
 for(const row of streets){
  const district=Number(row.district),parsed=parseStreetLabel(row.name);
  if(!parsed.street||!Number.isInteger(district)||district<1||district>5)continue;
  const key=normalizeStreet(parsed.street);
  const group=groups.get(key)||{street:parsed.street,key,entries:[]};
  const sig=district+'|'+JSON.stringify(parsed.ranges);
  if(!group.entries.some(e=>e.sig===sig))group.entries.push({district,ranges:parsed.ranges,unreadable:!!parsed.unreadable,label:row.name,sig});
  groups.set(key,group);
 }
 return [...groups.values()].map(g=>({...g,multi:new Set(g.entries.map(e=>e.district)).size>1||g.entries.some(e=>e.ranges)}))
  .sort((a,b)=>a.street.localeCompare(b.street,'de'));
}

// Common spellings: "Str.", "str", "Strasse" all mean "Straße".
const queryKey=q=>normalizeStreet(String(q||'').replace(/str\.?(?=\s|$)/gi,'straße'));
function distance(a,b,max){
 if(Math.abs(a.length-b.length)>max)return max+1;
 let prev=Array.from({length:b.length+1},(_,i)=>i),prev2=null;
 for(let i=1;i<=a.length;i++){
  const cur=[i];let best=i;
  for(let j=1;j<=b.length;j++){
   let v=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
   if(prev2&&i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,prev2[j-2]+1);
   cur.push(v);best=Math.min(best,v);
  }
  if(best>max)return max+1;
  prev2=prev;prev=cur;
 }
 return prev[b.length];
}
export function suggestStreets(index,query,limit=8){
 const raw=queryKey(query),q=raw.replace(/\d+[a-z]?$/,'');
 if(q.length<2)return [];
 const scored=[];
 for(const g of index){
  const k=g.key;let score=null;
  if(k===q)score=0;else if(k.startsWith(q))score=1;else if(k.includes(q))score=2;
  else if(q.length>=4){const max=q.length>=8?2:1,d=Math.min(distance(q,k,max),distance(q,k.slice(0,q.length),max));if(d<=max)score=3+d;}
  if(score!==null)scored.push({g,score});
 }
 return scored.sort((a,b)=>a.score-b.score||a.g.street.localeCompare(b.g.street,'de')).slice(0,limit).map(x=>x.g);
}
// A house number typed after the street ("Hauptstraße 12") is taken over into the house-number field.
export function houseFromQuery(query){return String(query||'').match(/\s(\d{1,4}\s*[a-z]?)\s*$/i)?.[1]?.replace(/\s+/g,'')||''}

const inRange=(h,r)=>cmpHouse(h,r.from)>=0&&cmpHouse(h,r.to)<=0;
export function resolveDistrict(group,house=''){
 if(!group)return {status:'unknown'};
 const districts=[...new Set(group.entries.map(e=>e.district))];
 if(!group.entries.some(e=>e.ranges)&&districts.length===1)return {status:'ok',district:districts[0]};
 if(group.entries.some(e=>e.unreadable))return {status:'unclear'};
 if(!String(house).trim())return {status:'need-house'};
 const h=parseHouseNumber(house);
 if(!h)return {status:'invalid-house'};
 const hits=[...new Set(group.entries.filter(e=>e.ranges&&e.ranges.some(r=>inRange(h,r))).map(e=>e.district))];
 return hits.length===1?{status:'ok',district:hits[0],house:houseText(h)}:{status:'unclear',house:houseText(h)};
}

export function upcomingWaste(data,district,rhythm,today){
 return (data?.dates||[]).filter(x=>x.district===district&&x.date>=today&&(String(rhythm)!=='4'||!x.extra));
}
// Which years are confirmed for this district? Used to say clearly when next year's dates are still missing.
// The city publishes the following year's calendar at the end of December. From October on, or when the
// confirmed dates run out within 60 days, the app says plainly that next year's dates are not confirmed yet.
export function yearCoverage(data,district,today){
 const year=Number(today.slice(0,4)),dates=(data?.dates||[]).filter(x=>x.district===district);
 const last=dates.reduce((m,x)=>x.date>m?x.date:m,'');
 const hasNextYear=dates.some(x=>x.date.startsWith(String(year+1)));
 const daysLeft=last?Math.round((Date.parse(last+'T12:00:00Z')-Date.parse(today+'T12:00:00Z'))/86400000):-1;
 return {year,nextYear:year+1,hasNextYear,last,warnNextYear:!hasNextYear&&(Number(today.slice(5,7))>=10||daysLeft<=60)};
}
export function resolveChoice(index,choice){
 if(!choice?.street)return null;
 const group=index.find(g=>g.key===normalizeStreet(choice.street));
 return {group,...resolveDistrict(group,choice.house)};
}

// Accepts the public file (abfall.json) and normalises it to the shape of the private setup pack.
export function parsePublicWaste(value){
 const invalid=()=>new Error('Die Abfuhrdaten sind unvollständig.');
 if(!value||value.format!==PUBLIC_WASTE_FORMAT||!Array.isArray(value.streets)||!Array.isArray(value.dates)||!validDate(value.through)||!Number.isFinite(Date.parse(value.checkedAt)))throw invalid();
 if(value.streets.length<50||value.streets.length>1500||value.dates.length<20||value.dates.length>4000)throw invalid();
 const streets=value.streets.map((x,i)=>{if(typeof x?.name!=='string'||!x.name.trim()||x.name.length>150||!Number.isInteger(x.district)||x.district<1||x.district>5)throw invalid();return {id:i+1,name:x.name.trim(),district:x.district}});
 const dates=value.dates.map(x=>{const type=TYPE_ALIASES[x?.type]||x?.type;if(!validDate(x?.date)||!Number.isInteger(x.district)||x.district<1||x.district>5||!WASTE_TYPES.includes(type))throw invalid();return {date:x.date,district:x.district,type,extra:!!x.extra&&type==='Restmüll'}});
 const districts=new Set(dates.map(d=>d.district));if(districts.size<5)throw invalid();
 return {streets,dates:dates.sort((a,b)=>a.date.localeCompare(b.date)||a.type.localeCompare(b.type)),through:value.through,checkedAt:value.checkedAt,sourceURL:value.sourceURL,streetsURL:value.streetsURL};
}

// Public file: reloaded on each visit, kept on the device for offline use. A missing file (publication
// switched off) also removes the device copy, so withdrawn data is not shown any longer.
export const PUBLIC_WASTE_CACHE='verl-waste-public-v1';
export async function loadPublicWaste(url,{fetchImpl=globalThis.fetch,storage=globalThis.localStorage}={}){
 try{
  const r=await fetchImpl(url+(url.includes('?')?'&':'?')+'t='+Date.now(),{cache:'no-store'});
  if(r.ok){const raw=await r.json(),data=parsePublicWaste(raw);try{storage?.setItem(PUBLIC_WASTE_CACHE,JSON.stringify(raw))}catch{}return {data,origin:'public'}}
  if(r.status===404||r.status===410){try{storage?.removeItem(PUBLIC_WASTE_CACHE)}catch{}return null}
 }catch{}
 try{const raw=JSON.parse(storage?.getItem(PUBLIC_WASTE_CACHE)||'null');if(raw)return {data:parsePublicWaste(raw),origin:'cached'}}catch{}
 return null;
}

// The user's choice stays on this device only and only if they want it remembered.
export const WASTE_CHOICE_KEY='verl-waste-choice-v1';
export function readWasteChoice(storage=globalThis.localStorage){
 try{const x=JSON.parse(storage?.getItem(WASTE_CHOICE_KEY)||'null');if(!x||typeof x.street!=='string'||!x.street||x.street.length>100)return null;return {street:x.street,house:typeof x.house==='string'?x.house.slice(0,8):'',rhythm:x.rhythm==='4'?'4':'2'};}catch{return null}
}
export function saveWasteChoice(choice,storage=globalThis.localStorage){
 try{if(!choice){storage?.removeItem(WASTE_CHOICE_KEY);return true}storage?.setItem(WASTE_CHOICE_KEY,JSON.stringify({street:choice.street,house:choice.house||'',rhythm:choice.rhythm==='4'?'4':'2'}));return true}catch{return false}
}
