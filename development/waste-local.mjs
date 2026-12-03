const maxBytes=800000;
const validateDate=s=>{const m=/^(\d{4})(\d{2})(\d{2})(?:T\d{6}Z?)?$/.exec(s);if(!m)return null;const iso=m.slice(1,4).join('-');const d=new Date(iso+'T12:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===iso?iso:null};
const TYPES=[[/restm[uü]ll|graue\s+tonne/i,'Restmüll'],[/kompost|bio(?:tonne|abfall|m[uü]ll)/i,'Biotonne'],[/papier|blaue\s+tonne/i,'Papiertonne'],[/gelbe(?:n|r)?\s+tonne|wertstofftonne/i,'Gelbe Tonne']];
export function readWasteCalendar(input,selectedDistrict){
 const district=Number(selectedDistrict);
 if(![1,2,3,4,5].includes(district))throw new Error('Bitte wähle zuerst deinen Abfuhrbezirk.');
 if(typeof input!=='string'||input.length>maxBytes||!/^\s*BEGIN:VCALENDAR\s*$/m.test(input)||!/^END:VCALENDAR\s*$/m.test(input))throw new Error('Bitte wähle eine gültige Kalenderdatei (.ics).');
 const rows=new Map();
 let otherDistrict=false;
 const unfolded=input.replace(/^\uFEFF/,'').replace(/\r?\n[ \t]/g,'').replace(/\r\n?/g,'\n');
 for(const match of unfolded.matchAll(/^BEGIN:VEVENT\n([\s\S]*?)^END:VEVENT\s*$/gm)){
  const fields={};let componentDepth=0;
  for(const line of match[1].split('\n')){
   if(/^BEGIN:/i.test(line)){componentDepth++;continue;}
   if(/^END:/i.test(line)){componentDepth=Math.max(0,componentDepth-1);continue;}
   if(componentDepth)continue;
   const i=line.indexOf(':');if(i<1)continue;
   const name=line.slice(0,i).split(';')[0].toUpperCase();
   if(['SUMMARY','DTSTART','LOCATION','STATUS','DESCRIPTION'].includes(name)&&!(name in fields))fields[name]=line.slice(i+1);
  }
  if(String(fields.STATUS||'').toUpperCase()==='CANCELLED')continue;
  const title=fields.SUMMARY||'', date=validateDate(fields.DTSTART||''), kind=TYPES.find(([p])=>p.test(title))?.[1];
  if(!date||!kind)continue;
  const hint=[fields.LOCATION,title,fields.DESCRIPTION].filter(Boolean).join(' ');
  const actual=+(hint.match(/(?:abfuhr\s*bezirk|bezirk)\s*[:#-]?\s*([1-5])(?:\b|$)/i)?.[1]||0);
  if(actual&&actual!==district){otherDistrict=true;continue;}
  const extra=kind==='Restmüll'&&/zusatz/i.test(title),key=date+'|'+kind;
  const previous=rows.get(key);if(!previous||previous.extra&&!extra)rows.set(key,{date,type:kind,extra});
 }
 if(!rows.size)throw new Error(otherDistrict?'Die Datei enthält keine Abfuhrtermine für den ausgewählten Bezirk.':'In der Datei wurden keine passenden Abfuhrtermine gefunden.');
 return [...rows.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.type.localeCompare(b.type));
}
