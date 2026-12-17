export const DAYS=['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'];
export function berlinNow(now=new Date()) {const p=Object.fromEntries(new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]));return {date:`${p.year}-${p.month}-${p.day}`,time:`${p.hour}:${p.minute}`};}
export const dayIndex=date=>(new Date(date+'T12:00:00Z').getUTCDay()+6)%7;
export function holiday(date) {const y=+date.slice(0,4),md=date.slice(5);if(['01-01','05-01','10-03','11-01','12-25','12-26'].includes(md))return true;const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),month=Math.floor((h+l-7*m+114)/31),day=(h+l-7*m+114)%31+1;const easter=new Date(Date.UTC(y,month-1,day,12));return [-2,1,39,50,60].some(n=>{const x=new Date(easter);x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)===date;});}
export function hoursForDate(item,date,library=false) {const special=library?item.openLibrarySpecialHours?.find(x=>x.date===date):item.specialHours?.find(x=>x.date===date);if(special)return special.ranges; if(holiday(date))return item.id==='wertstoffhof-verl'?[]:null;if(['12-24','12-31'].includes(date.slice(5)))return null;return (library?item.openLibraryWeek:item.week)?.[dayIndex(date)]??null;}
export function formatHourRanges(ranges,locale='de-DE') {
 if(!Array.isArray(ranges))return locale==='ru-RU'?'Не подтверждено':'Nicht bestätigt';
 if(!ranges.length)return locale==='ru-RU'?'Закрыто':'Geschlossen';
 return ranges.map(([from,to])=>to?from+'–'+to:locale==='ru-RU'?'с '+from+' (время закрытия не указано)':'ab '+from+' (Schlusszeit unbekannt)').join(' · ');
}
export function openingState(item,now=new Date(),library=false) {
 const {date,time}=berlinNow(now),ranges=hoursForDate(item,date,library);
 const special=item.specialHours?.find(x=>x.date===date);
 const publishedClosure=!library&&special?.reason==='published-closure'&&special.ranges.length===0;
 const partial=!!ranges?.some(([from,to])=>from&&to===null);
 const specialSource=item.extraSources?.find(x=>x.kind===(library?'openLibrarySpecialHours':'specialHours')&&(library?x.openLibrarySpecialHours:x.specialHours)?.some(s=>s.date===date));
 const stale=!item.checkedAt||now-new Date(item.checkedAt)>72*3600000||specialSource&&(specialSource.status==='error'||!specialSource.checkedAt||now-new Date(specialSource.checkedAt)>72*3600000);
 let label=!ranges?'Sonderzeiten oder Öffnung nicht bestätigt':!ranges.length?'Heute regulär geschlossen':ranges.some(([a,b])=>b&&time>=a&&time<b)?'Laut Wochenplan jetzt geöffnet':partial?'Öffnungsbeginn bestätigt · Schlusszeit unbekannt':'Laut Wochenplan jetzt geschlossen';
 if(stale||item.status==='error'||item.status==='changed')label='Aktuellen Stand bitte prüfen';
 if(publishedClosure&&item.status!=='error')label='Laut veröffentlichtem Sonderplan geschlossen';
 let next=null;
 for(let n=0;n<8&&!next;n++){
  const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);
  const key=d.toISOString().slice(0,10),rs=hoursForDate(item,key,library);
  for(const [from,to] of rs||[])if(n||(to?to>time:from>time)){next={date:key,from,to};break;}
 }
 return {date,time,ranges,label,next,stale,publishedClosure,partial};
}
export function relevantToAudience(item) {const text=[item.title,item.audience,item.targetGroup].filter(Boolean).join(' ');return !/\b(?:Senior(?:en|innen)?[\w-]*|Rentner[\w-]*|Rentenberatung|Ruhestand|Rollator[\w-]*|Demenz[\w-]*|Wohnberatung)\b|55\s*plus|60\s*plus/i.test(text);}
export function upcomingTips(tips,data,today) {const limit=new Date(today+'T12:00:00Z');limit.setUTCDate(limit.getUTCDate()+42);return (tips?.items||[]).filter(relevantToAudience).map(t=>{const dates=(t.dates||[{date:t.date,time:t.time}]).filter(d=>d.date>=today&&d.date<=limit.toISOString().slice(0,10));const event=(data.events||[]).find(e=>e.date===dates[0]?.date&&(e.url===t.sourceURL||e.title===t.eventTitle));return {...t,next:dates[0],dates,calendarConfirmed:!!event};}).filter(t=>t.next&&(!t.validUntil||today<=t.validUntil)).sort((a,b)=>a.next.date.localeCompare(b.next.date));}

