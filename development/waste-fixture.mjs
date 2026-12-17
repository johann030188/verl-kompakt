// Synthetic test data in the format of abfall.json. Street names and dates are made up for tests;
// the real street directory and calendar of Stadt Verl are not part of the repository.
import {PUBLIC_WASTE_FORMAT} from './waste-directory.mjs';

const TYPES=['Restmüll','Biotonne','Papiertonne','Gelbe Tonne'];
const iso=d=>d.toISOString().slice(0,10);
export function wasteFixture(today='2026-12-17',{days=120,checkedAt}={}){
 const streets=[
  {name:'Amselweg',district:2},
  {name:'Bahnhofstraße',district:3},
  {name:'Hauptstraße',district:1},
  {name:'Östernweg',district:4},{name:'Östernweg',district:4},
  {name:'Lindenallee von Hs-Nr 138-207',district:1},
  {name:'Lindenallee von Hs-Nr 6-113c',district:4},
  {name:'Rosenweg Hs-Nr 145',district:4},
  {name:'Rosenweg von Hs-Nr 28-63',district:3},
  {name:'Sendweg von Hs-Nr 1-115 u. 288-434',district:4},
  {name:'Sendweg von Hs-Nr 141-227',district:3},
 ];
 for(let i=1;streets.length<60;i++)streets.push({name:'Testweg '+i,district:1+i%5});
 const dates=[],start=new Date(today+'T12:00:00Z');
 for(let district=1;district<=5;district++)for(let d=district-1,k=0;d<days;d+=7,k++){
  const day=new Date(start);day.setUTCDate(day.getUTCDate()+d);
  dates.push({date:iso(day),district,type:TYPES[k%4],extra:false});
  if(k%4===0){const extra=new Date(day);extra.setUTCDate(extra.getUTCDate()+14);dates.push({date:iso(extra),district,type:'Restmüll',extra:true});}
 }
 dates.sort((a,b)=>a.date.localeCompare(b.date));
 return {format:PUBLIC_WASTE_FORMAT,sourceURL:'https://www.verl.de/service/abfallentsorgung/umwelt-und-abfallkalender.html',streetsURL:'https://www.verl.de/service/abfallentsorgung/umwelt-und-abfallkalender/abfuhrbezirke.html',checkedAt:checkedAt||today+'T06:00:00.000Z',through:dates.at(-1).date,streets,dates};
}
