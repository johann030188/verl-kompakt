export const PACK_FORMAT='Verl kompakt – Private Abfuhrdaten 1';
export const LOCAL_PRIVATE_WASTE='verl-private-waste-v1';
export const MAX_PRIVATE_WASTE_SIZE=320_000;
const validDistrict=d=>Number.isInteger(d)&&d>=1&&d<=5;
const validDate=value=>{
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const d=new Date(value+'T12:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===value;
};
const kind=new Set(['Restmüll','Biotonne','Papiertonne','Gelbe Tonne']);
export const normalizeStreet=s=>s.toLocaleLowerCase('de-DE').replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[-.\s]+/g,'');
export function parsePrivateWaste(text){
 const invalid=()=>new Error('Das ist keine passende private Einrichtungsdatei für Verl kompakt.');
 if(typeof text!=='string'||text.length>MAX_PRIVATE_WASTE_SIZE)throw invalid();
 let outer;try{outer=JSON.parse(text)}catch{throw invalid()}
 const d=outer?.data;
 if(outer?.format!==PACK_FORMAT||!Array.isArray(d?.streets)||!Array.isArray(d?.dates)||d.streets.length<1||d.streets.length>900||d.dates.length<1||d.dates.length>1800||!validDate(d.through)||!Number.isFinite(Date.parse(d.checkedAt)))throw invalid();
 const ids=new Set(),dates=new Map();
 const streets=d.streets.map(x=>{
  if(!Number.isSafeInteger(x?.id)||x.id<1||ids.has(x.id)||typeof x.name!=='string'||!x.name.trim()||x.name.length>150||/[\x00-\x1f]/.test(x.name)||!validDistrict(x.district))throw invalid();
  ids.add(x.id);return {id:x.id,name:x.name.trim(),district:x.district};
 }).sort((a,b)=>a.name.localeCompare(b.name,'de'));
 for(const x of d.dates){
  if(!validDate(x?.date)||x.date>d.through||!validDistrict(x.district)||!kind.has(x.type)||typeof x.extra!=='boolean'||(x.extra&&x.type!=='Restmüll'))throw invalid();
  const key=[x.date,x.district,x.type].join('|'),old=dates.get(key);
  if(!old||old.extra&&!x.extra)dates.set(key,{date:x.date,district:x.district,type:x.type,extra:x.extra});
 }
 const districts=new Set([...dates.values()].map(d=>d.district));for(const s of streets)if(!districts.has(s.district))throw invalid();
 return {streets,dates:[...dates.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.type.localeCompare(b.type)),through:d.through,checkedAt:d.checkedAt};
}
export function futureWaste(data,streetId,rhythm,today){
 const street=data?.streets.find(x=>x.id===Number(streetId));if(!street)return [];
 return data.dates.filter(x=>x.date>=today&&x.district===street.district&&(String(rhythm)!=='4'||!x.extra));
}
