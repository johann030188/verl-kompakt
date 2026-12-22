const text=value=>typeof value==='string'?value.replace(/\s+/g,' ').trim():'';
const dateISO=value=>{const s=text(value);if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const d=new Date(s+'T12:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s?s:null;};
const clock=value=>{const s=text(value);return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s)?s:null;};
const sourceURL=value=>{try{const u=new URL(value);return u.protocol==='https:'?u.href:''}catch{return ''}};
const money=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0?Math.round(value*100)/100:null;
const count=value=>{const n=Number(value);return Number.isInteger(n)&&n>=0&&n<=30?n:null;};
function hash(s){let a=2166136261,b=2246822519;for(const char of s){const n=char.codePointAt(0);a=Math.imul(a^n,16777619);b=Math.imul(b^n,3266489917);}return (a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0');}
export function canonicalEvent(value={}){const e=value&&typeof value==='object'?value:{},dates=(Array.isArray(e.dates)&&e.dates.length?e.dates:[{date:e.date,time:e.time,endTime:e.endTime}]).map(d=>({date:dateISO(d?.date),time:clock(d?.time),endTime:clock(d?.endTime)})).filter(d=>d.date).map(d=>({...d,endTime:d.time&&d.endTime&&d.endTime>d.time?d.endTime:null}));const unique=[...new Map(dates.map(d=>[d.date+'|'+(d.time||''),d])).values()].sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')));const first=unique[0]||{};const url=sourceURL(e.sourceURL||e.url);return {id:text(e.id),title:text(e.title)||'Veranstaltung in Verl',date:first.date||null,time:first.time||null,endTime:first.endTime||null,dates:unique,location:text(e.location),description:text(e.description||e.summary),sourceURL:url,url};}
export function eventKey(event){const e=canonicalEvent(event);return 'verl-event-'+hash([e.sourceURL,e.title,e.dates.map(d=>d.date+'T'+(d.time||'')).join('|')].join('\n'));}
export function eventPriceFor(event,prices){const e=canonicalEvent(event),rows=Array.isArray(prices)?prices:prices?.items;if(!Array.isArray(rows))return null;return rows.find(p=>{const match=Array.isArray(p.eventMatch)?p.eventMatch:[p.eventMatch];return (e.id&&p.id===e.id||match.some(title=>typeof title==='string'&&text(title)===e.title)||Array.isArray(p.matchAllTokens)&&p.matchAllTokens.every(t=>e.title.toLocaleLowerCase('de').includes(String(t).toLocaleLowerCase('de'))))&&(!p.validFrom||!e.date||e.date>=p.validFrom)&&(!p.validUntil||!e.date||e.date<=p.validUntil);})||null;}
function childAgesKnown(tariff,ages,children){return children===0||Array.isArray(ages)&&ages.length===children&&Number.isInteger(tariff?.childAgeMin)&&Number.isInteger(tariff?.childAgeMax)&&ages.every(age=>typeof age==='number'&&Number.isInteger(age)&&age>=tariff.childAgeMin&&age<=tariff.childAgeMax);}
export function calculateEventTotal(price,adults=2,children=2,ages=[7,10]){const a=count(adults),c=count(children),unknown=reason=>({status:'unconfirmed',entryEUR:null,totalEUR:null,reason,usedFamilyTicket:false});if(a===null||c===null||a+c===0)return unknown('Bitte eine gültige Personenzahl wählen.');if(!price||typeof price!=='object')return unknown('Für diese Veranstaltung sind keine geprüften Preise hinterlegt.');const tariff=price.regular||{},isFree=price.free===true;let entry=null,usedFamilyTicket=false;if(isFree)entry=0;else {const childOK=childAgesKnown(tariff,ages,c),adultEUR=money(tariff.adultEUR),childEUR=money(tariff.childEUR),familyEUR=money(tariff.familyEUR);if((a===0||adultEUR!==null)&&(c===0||childEUR!==null&&childOK))entry=Math.round(((a?adultEUR*a:0)+(c?childEUR*c:0))*100)/100;const familyOK=familyEUR!==null&&Number.isInteger(tariff.familyAdults)&&Number.isInteger(tariff.familyChildren)&&a===tariff.familyAdults&&c===tariff.familyChildren&&childOK;if(familyOK&&(entry===null||familyEUR<entry)){entry=familyEUR;usedFamilyTicket=true;}}
 if(entry===null)return unknown('Tarif oder Alterszuordnung für die gewählte Gruppe ist nicht vollständig bestätigt.');const fees=price.bookingFeeStatus,fee=money(price.bookingFeeEUR);if(fees==='included')return {status:'total',entryEUR:entry,totalEUR:entry,reason:'Bestätigte Preise einschließlich veröffentlichter Gebühren.',usedFamilyTicket};if(fees==='additional-known'&&fee!==null){const scope=price.bookingFeeScope,multiplier=scope==='per-order'?1:scope==='per-person'?a+c:scope==='per-ticket'&&!usedFamilyTicket?a+c:null;if(multiplier!==null)return {status:'total',entryEUR:entry,totalEUR:Math.round((entry+fee*multiplier)*100)/100,reason:'Bestätigte Eintrittspreise und ausgewiesene Zusatzgebühr.',usedFamilyTicket};}
 return {status:'known-entry',entryEUR:entry,totalEUR:null,reason:'Mögliche Buchungs- oder Zusatzgebühren sind nicht vollständig bestätigt.',usedFamilyTicket};}
function berlin(now){const p=Object.fromEntries(new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]));return {date:`${p.year}-${p.month}-${p.day}`,time:`${p.hour}:${p.minute}`};}
const isoStamp=date=>date.toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
function shiftDate(date,days){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
export const defaultReminder={mode:'days',days:1,time:'18:00'};
const berlinFormatter=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function berlinInstant(date,time){
 const target=Date.parse(date+'T'+time+':00Z');
 // Europe/Berlin is UTC+1 or UTC+2 for the calendar's modern dates.
 for(const offset of [2,1]){
  const candidate=new Date(target-offset*3600000);
  if(berlinFormatter.format(candidate)===date+' '+time)return candidate;
 }
 return null;
}
export function eventAlarmInstant(value,choice=defaultReminder,now=new Date()){
 const d=typeof value==='string'?{date:value}:value;
 if(!dateISO(d?.date)||choice?.mode==='none')return null;
 let reminder;
 if(choice?.mode==='minutes'){
  if(!clock(d.time)||![30,60,120].includes(choice.minutes))return null;
  const start=berlinInstant(d.date,d.time);
  if(start)reminder=new Date(+start-choice.minutes*60000);
 }else if(choice?.mode==='days'&&Number.isInteger(choice.days)&&choice.days>=1&&choice.days<=30&&clock(choice.time)){
  reminder=berlinInstant(shiftDate(d.date,-choice.days),choice.time);
 }
 return reminder>now?reminder:null;
}
export function eventReminderAt(value,now=new Date(),choice=defaultReminder){
 const reminder=eventAlarmInstant(value,choice,now);
 return reminder?isoStamp(reminder):null;
}
export function upcomingCalendarDates(value,now=new Date()){
 const current=berlin(now);
 return canonicalEvent(value).dates.filter(d=>d.date>current.date||d.date===current.date&&(!d.time||d.time>=current.time));
}
export function googleEventURL(value, now=new Date()){
 const e=canonicalEvent(value),d=upcomingCalendarDates(e,now)[0];if(!d)return '';
 const day=d.date.replaceAll('-',''),short=t=>t.replace(':','');
 const start=d.time?day+'T'+short(d.time)+'00':day;
 const end=d.time?(d.endTime?day+'T'+short(d.endTime)+'00':start):shiftDate(d.date,1).replaceAll('-','');
 const u=new URL('https://calendar.google.com/calendar/render');
 u.searchParams.set('action','TEMPLATE');u.searchParams.set('text',e.title);u.searchParams.set('dates',start+'/'+end);u.searchParams.set('ctz','Europe/Berlin');
 if(e.location)u.searchParams.set('location',e.location);
 if(e.sourceURL)u.searchParams.set('details','Quelle: '+e.sourceURL);
 return u.href;
}
const escapeICS=value=>String(value??'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
function fold(line){const encoder=new TextEncoder();let out='',part='',bytes=0;for(const char of line){const length=encoder.encode(char).length;if(bytes+length>73){out+=part+'\r\n ';part='';bytes=1;}part+=char;bytes+=length;}return out+part;}
export function eventICS(events,now=new Date(),choice=defaultReminder){const current=berlin(now),stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z'),lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Verl kompakt//Veranstaltungen//DE','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:Verl kompakt – Merkliste','X-WR-TIMEZONE:Europe/Berlin','BEGIN:VTIMEZONE','TZID:Europe/Berlin','BEGIN:DAYLIGHT','DTSTART:19700329T020000','RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU','TZOFFSETFROM:+0100','TZOFFSETTO:+0200','TZNAME:CEST','END:DAYLIGHT','BEGIN:STANDARD','DTSTART:19701025T030000','RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU','TZOFFSETFROM:+0200','TZOFFSETTO:+0100','TZNAME:CET','END:STANDARD','END:VTIMEZONE'],seen=new Set();for(const raw of Array.isArray(events)?events:[]){const e=canonicalEvent(raw);for(const d of e.dates){if(d.date<current.date||d.date===current.date&&d.time&&d.time<current.time)continue;const key=[e.sourceURL,e.title,d.date,d.time||''].join('|');if(seen.has(key))continue;seen.add(key);lines.push('BEGIN:VEVENT','UID:'+hash([e.sourceURL||e.id,e.title,d.date,d.time||''].join('|'))+'@verl-kompakt','DTSTAMP:'+stamp);const day=d.date.replaceAll('-','');if(d.time){lines.push('DTSTART;TZID=Europe/Berlin:'+day+'T'+d.time.replace(':','')+'00');if(d.endTime)lines.push('DTEND;TZID=Europe/Berlin:'+day+'T'+d.endTime.replace(':','')+'00');}else lines.push('DTSTART;VALUE=DATE:'+day);lines.push('SUMMARY:'+escapeICS(e.title));if(e.location)lines.push('LOCATION:'+escapeICS(e.location));const description=[e.description,e.sourceURL?'Offizielle Quelle: '+e.sourceURL:'','Kalenderexport: gespeicherter Stand; spätere Änderungen beim Veranstalter prüfen.'].filter(Boolean).join('\n');lines.push('DESCRIPTION:'+escapeICS(description));if(e.sourceURL)lines.push('URL:'+e.sourceURL);const alarm=eventReminderAt(d,now,choice);if(alarm)lines.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+escapeICS('Erinnerung: '+e.title),'TRIGGER;VALUE=DATE-TIME:'+alarm,'END:VALARM');lines.push('END:VEVENT');}}lines.push('END:VCALENDAR');return lines.map(fold).join('\r\n')+'\r\n';}
// Short, confirmed price facts for an event card, e.g. [['Erwachsene','12 €'],['Kinder','frei']]. Null if not confirmed.
export function priceFacts(price){
 if(!price||typeof price!=='object')return null;
 if(price.free===true)return [['Eintritt frei','']];
 const r=price.regular||{},eur=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?(v===0?'frei':(Number.isInteger(v)?String(v):v.toFixed(2).replace('.',','))+' €'):null;
 const facts=[['Erwachsene',eur(r.adultEUR)],['Kinder',eur(r.childEUR)],['Familie',eur(r.familyEUR)]].filter(([,v])=>v);
 return facts.length?facts:null;
}

// A confirmed paid entry can have its price only in a reviewed note (for
// example one price per ticket), or in selectable tariffs. Keep those details.
export function hasPriceDetails(price){
 if(!price||typeof price!=='object')return false;
 const variants=Array.isArray(price.variants)?price.variants:Array.isArray(price.regular?.variants)?price.regular.variants:[];
 return typeof price.free==='boolean'||!!priceFacts(price)||variants.some(v=>typeof v.free==='boolean'||!!priceFacts(v.regular?v:{regular:v}));
}
