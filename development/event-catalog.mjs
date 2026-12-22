import {relevantToAudience,upcomingTips} from './local-guide-utils.mjs';
import {eventPriceFor} from './event-tools.mjs';
export function combinedEvents(data={}){
 const tips=(data.eventTips?.items||[]).flatMap(t=>(t.dates||[t]).filter(d=>d.date&&(!t.validUntil||d.date<=t.validUntil)).map(d=>({...t,...d,id:(t.id||t.eventTitle||t.title)+'|'+d.date,tipId:t.id,title:t.eventTitle||t.title,url:t.sourceURL,note:t.caution,category:t.category||(/markt/i.test(t.title)?'Märkte':'Kultur')})));
 const rows=[...(data.events||[]),...(data.venueEvents?.items||[]),...(data.flyProgram?.events||[]),...tips].filter(e=>e&&e.date&&e.title&&relevantToAudience(e)),byKey=new Map(),seen=new Set();
 for(const e of rows){const keys=eventIdentity(e).filter(k=>k.startsWith(e.date+'|'));if(keys.some(k=>seen.has(k)))continue;keys.forEach(k=>seen.add(k));byKey.set(keys[0],e);}
 return [...byKey.values()].sort((a,b)=>(a.date+(a.time||'23:59')).localeCompare(b.date+(b.time||'23:59'))||a.title.localeCompare(b.title,'de'));
}
export const EVENT_TOPICS=['Alle','FLY','Märkte & Feste','Familie','Oldtimer & Motor','Zirkus & Shows','Kultur','Sport'];
export function matchesEventTopic(e,topic){const text=[e.title,e.category].join(' ');return topic==='Alle'||topic==='FLY'&&e.provider==='FLY'||topic==='Märkte & Feste'&&/markt|märkte|basar|fest|advent/i.test(text)||topic==='Oldtimer & Motor'&&/oldtimer|youngtimer|straßenkreuzer|motorrad|autotreff/i.test(text)||topic==='Zirkus & Shows'&&/zirkus|circus|show|variet[eé]|akrobat/i.test(text)||topic==='Familie'&&e.category==='Familie'||topic===e.category;}
export function matchesEventPeriod(e,period,today){if(e.date<today)return false;if(period==='all')return true;if(period==='today')return e.date===today;const dow=(new Date(today+'T12:00:00Z').getUTCDay()+6)%7,last=new Date(today+'T12:00:00Z');last.setUTCDate(last.getUTCDate()+6-dow);const end=last.toISOString().slice(0,10);if(period==='week')return e.date<=end;const first=new Date(last);first.setUTCDate(first.getUTCDate()-2);return e.date>=first.toISOString().slice(0,10)&&e.date<=end;}
export function matchesEventAge(e,age){if(!age)return true;return Number.isFinite(e.minAge)&&+age>=e.minAge&&(!Number.isFinite(e.maxAge)||+age<=e.maxAge);}
export function mergePublishedEventSources(previous,feed){const next={...previous},statuses=[...(previous.statuses||[])];for(const key of ['flyProgram','venueEvents']){const s=feed.sourceStatuses?.find(s=>s.id===key),old=statuses.find(s=>s.id===key);if(!s||Date.parse(s.checkedAt||'')<Date.parse(old?.checkedAt||''))continue;if(s.status==='ok'&&feed[key])next[key]=feed[key];const i=statuses.findIndex(x=>x.id===key);if(i>=0)statuses[i]=s;else statuses.push(s);}next.statuses=statuses;return next;}

export function upcomingEvent(e,today,time='00:00') {
 if(!e?.date)return false;
 const end=e.endDate||e.date;
 return end>today||end===today&&(!e.endTime||e.endTime>time);
}
function norm(value=''){return String(value).normalize('NFC').trim().toLocaleLowerCase('de').replace(/[’‘]/g,"'").replace(/[^\p{L}\p{N}]+/gu,' ').trim();}
export function eventIdentity(e){
 const url=e.sourceURL||e.url;
 const name=norm(e.eventTitle||e.title);
 return (e.dates?.length?e.dates:[e]).flatMap(d=>[url&&d.date+'|'+String(url).replace(/\/$/,''),name&&d.date+'|'+name].filter(Boolean));
}
export function eventSettingOf(e){
 if(['indoor','outdoor'].includes(e.setting))return e.setting;
 const place=e.location||'';
 if(/verler bücherei|bibliothek verl|ostwestfalenhalle|schützenhalle|hallenbad|aula|pfarrheim|kirche\b/i.test(place))return 'indoor';
 if(/(?:^|\b)(marktplatz|alter schulhof|freibad|spielplatz|sportplatz)\b/i.test(place)||/kutschfahrt.*verler westen/i.test(e.title))return 'outdoor';
 return '';
}
export function matchesEventExtras(e,data,free,setting){
 const price=eventPriceFor(e,data.eventPrices);
 return (!free||price?.free===true)&&(!setting||eventSettingOf(e)===setting);
}
export function featuredEvents(data,today,time){
 return upcomingTips(data.eventTips,data,today).map(t=>{
  const dates=t.dates.filter(d=>upcomingEvent(d,today,time));
  return {...t,date:dates[0]?.date,dates,next:dates[0]};
 }).filter(t=>t.next);
}
export function featuredEventKeys(tips){return new Set(tips.flatMap(eventIdentity));}
