export const DAYS=['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'];
export function berlinNow(now=new Date()) {const p=Object.fromEntries(new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]));return {date:`${p.year}-${p.month}-${p.day}`,time:`${p.hour}:${p.minute}`};}
export const dayIndex=date=>(new Date(date+'T12:00:00Z').getUTCDay()+6)%7;
function easterSunday(y) {const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),month=Math.floor((h+l-7*m+114)/31),day=(h+l-7*m+114)%31+1;return new Date(Date.UTC(y,month-1,day,12));}
const addDays=(date,n)=>{const x=new Date(date+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
const FIXED_DAYS={'01-01':'Neujahr','05-01':'Tag der Arbeit','10-03':'Tag der Deutschen Einheit','11-01':'Allerheiligen','12-24':'Heiligabend','12-25':'1. Weihnachtstag','12-26':'2. Weihnachtstag','12-31':'Silvester'};
const EASTER_DAYS=[[-2,'Karfreitag'],[1,'Ostermontag'],[39,'Christi Himmelfahrt'],[50,'Pfingstmontag'],[60,'Fronleichnam']];
// Public holidays in NRW plus Christmas Eve and New Year's Eve, on which many places change their hours.
export function holidayName(date) {if(FIXED_DAYS[date.slice(5)])return FIXED_DAYS[date.slice(5)];const easter=easterSunday(+date.slice(0,4)).toISOString().slice(0,10);return EASTER_DAYS.find(([n])=>addDays(easter,n)===date)?.[1]||'';}
export function holiday(date) {return !!holidayName(date)&&!['12-24','12-31'].includes(date.slice(5));}
const disposalDay={'wertstoffhof-verl':5,'gartenabfallannahme-marienstrasse':4};
export function hoursForDate(item,date,library=false) {const special=library?item.openLibrarySpecialHours?.find(x=>x.date===date):item.specialHours?.find(x=>x.date===date);if(special)return special.ranges;if(!library&&Object.hasOwn(disposalDay,item.id)&&dayIndex(date)!==disposalDay[item.id])return []; if(holiday(date))return item.id==='wertstoffhof-verl'?[]:null;if(['12-24','12-31'].includes(date.slice(5)))return null;return (library?item.openLibraryWeek:item.week)?.[dayIndex(date)]??null;}
export function formatHourRanges(ranges,locale='de-DE') {
 if(!Array.isArray(ranges))return locale==='ru-RU'?'Не подтверждено':'Nicht bestätigt';
 if(!ranges.length)return locale==='ru-RU'?'Закрыто':'Geschlossen';
 // In right-to-left text (Arabic) a bare „08:00–18:00“ is shown reversed: isolate each range left-to-right
 // and keep it on one line (word joiner after the dash).
 const range=(from,to)=>/^ar\b/.test(locale)?'\u2066'+from+'–\u2060'+to+'\u2069':from+'–'+to;
 return ranges.map(([from,to])=>to?range(from,to):locale==='ru-RU'?'с '+from+' (время закрытия не указано)':'ab '+from+' (Schlusszeit unbekannt)').join(' · ');
}
export function openingState(item,now=new Date(),library=false) {
 const {date,time}=berlinNow(now),ranges=hoursForDate(item,date,library);
 const special=item.specialHours?.find(x=>x.date===date);
 const publishedClosure=!library&&special?.reason==='published-closure'&&special.ranges.length===0;
 const partial=!!ranges?.some(([from,to])=>from&&to===null);
 const specialSource=item.extraSources?.find(x=>x.kind===(library?'openLibrarySpecialHours':'specialHours')&&(library?x.openLibrarySpecialHours:x.specialHours)?.some(s=>s.date===date));
 const stale=!item.checkedAt||now-new Date(item.checkedAt)>72*3600000||specialSource&&(specialSource.status==='error'||!specialSource.checkedAt||now-new Date(specialSource.checkedAt)>72*3600000);
 let label=!ranges?'Sonderzeiten oder Öffnung nicht bestätigt':!ranges.length?'Heute regulär geschlossen':ranges.some(([a,b])=>b&&time>=a&&time<b)?'Laut Wochenplan jetzt geöffnet':partial?'Öffnungsbeginn bestätigt · Schlusszeit unbekannt':'Laut Wochenplan jetzt geschlossen';
 if(!library&&!special&&Object.hasOwn(disposalDay,item.id)&&!ranges?.length)label=item.id==='wertstoffhof-verl'?'Heute geschlossen · regulär samstags':'Heute geschlossen · regulär freitags';
 if(stale||item.status==='error'||item.status==='changed')label='Aktuellen Stand bitte prüfen';
 if(publishedClosure&&item.status!=='error')label='Laut veröffentlichtem Sonderplan geschlossen';
 let next=null;
 for(let n=0;n<8&&!next;n++){
  const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);
  const key=d.toISOString().slice(0,10),rs=hoursForDate(item,key,library);
  for(const [from,to] of rs||[])if(n||(to?to>time:from>time)){const note=(library?item.openLibrarySpecialHours:item.specialHours)?.find(s=>s.date===key)?.note;next={date:key,from,to,...(note?{note}:{})};break;}
 }
 const note=(library?item.openLibrarySpecialHours?.find(s=>s.date===date):special)?.note||'';
 return {date,time,ranges,label,next,stale,publishedClosure,partial,note};
}
export function relevantToAudience(item) {const text=[item.title,item.audience,item.targetGroup].filter(Boolean).join(' ');return !/\b(?:Senior(?:en|innen)?[\w-]*|Rentner[\w-]*|Rentenberatung|Ruhestand|Rollator[\w-]*|Demenz[\w-]*|Wohnberatung)\b|55\s*plus|60\s*plus/i.test(text);}
export function upcomingTips(tips,data,today) {const limit=new Date(today+'T12:00:00Z');limit.setUTCDate(limit.getUTCDate()+42);return (tips?.items||[]).filter(relevantToAudience).map(t=>{const dates=(t.dates||[{date:t.date,time:t.time}]).filter(d=>d.date>=today&&d.date<=limit.toISOString().slice(0,10));const event=(data.events||[]).find(e=>e.date===dates[0]?.date&&(e.url===t.sourceURL||e.title===t.eventTitle));return {...t,next:dates[0],dates,calendarConfirmed:!!event};}).filter(t=>t.next&&(!t.validUntil||today<=t.validUntil)).sort((a,b)=>a.next.date.localeCompare(b.next.date));}
// Holidays, Christmas Eve/New Year's Eve and published special hours in the coming weeks, so a card shows them
// before the day comes. Days without a provider statement stay "not confirmed"; nothing is guessed.
// Consecutive days with the same hours are grouped (e.g. closed 25.12.–29.12.).
export function upcomingDeviations(item,today,{days=21,specialDays=45,library=false,limit=8}={}) {
 const special=library?item.openLibrarySpecialHours:item.specialHours,week=library?item.openLibraryWeek:item.week,rows=[];
 for(let n=0;n<specialDays;n++){
  const date=addDays(today,n),entry=special?.find(x=>x.date===date),name=holidayName(date);
  if(entry){const regular=week?.[dayIndex(date)];if(!name&&!entry.note&&entry.ranges.length&&JSON.stringify(regular)===JSON.stringify(entry.ranges))continue;rows.push({date,to:date,ranges:entry.ranges,name,kind:entry.reason==='published-closure'?'closure':'special',...(entry.note?{note:entry.note}:{})});}
  else if(n<days&&name)rows.push({date,to:date,ranges:hoursForDate(item,date,library),name,kind:'holiday'});
 }
 const grouped=[];
 for(const r of rows){const last=grouped.at(-1);if(last&&last.note===r.note&&addDays(last.to,1)===r.date&&JSON.stringify(last.ranges)===JSON.stringify(r.ranges)&&(last.kind==='holiday')===(r.kind==='holiday')){last.to=r.date;last.names.push(r.name);}else grouped.push({...r,names:[r.name]});}
 return grouped.slice(0,limit).map(({names,...r})=>({...r,name:r.date===r.to?r.name:'',unconfirmed:!Array.isArray(r.ranges)}));
}
