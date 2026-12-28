import {upcomingDeviations,relevantToAudience} from './local-guide-utils.mjs';
import {combinedEvents} from './event-catalog.mjs';

const shift=(date,n)=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
const weekday=date=>new Date(date+'T12:00:00Z').getUTCDay();

// Places whose closures and extra openings many people need to know about.
const PLACES=[
 ['rathaus-verl','Rathaus'],['buergerservice-verl','Bürgerbüro'],['wertstoffhof-verl','Wertstoffhof'],
 ['gartenabfallannahme-marienstrasse','Gartenabfallannahme'],['bibliothek-verl','Bibliothek · Service']
];

// Only dates a provider has published: no guessed holiday rows.
export function soonNotices(data,today,days=16){
 const end=shift(today,days-1),rows=[];
 for(const [id,label] of PLACES){
  const item=data.openingHours?.items?.find(x=>x.id===id);if(!item)continue;
  const entries=upcomingDeviations(item,today,{days:0,specialDays:60,limit:20}).filter(r=>r.date<=end&&Array.isArray(r.ranges)).map(r=>({from:r.date,to:r.to,ranges:r.ranges}));
  if(!entries.length)continue;
  const twin=id==='buergerservice-verl'&&rows.find(r=>r.id==='rathaus-verl'&&JSON.stringify(r.entries)===JSON.stringify(entries));
  // A closed service desk does not mean the Open Library is closed.
  const extra=id==='bibliothek-verl'&&(item.openLibrarySpecialHours||[]).some(s=>s.date>=today&&s.date<=end&&s.ranges.length)?'Open Library mit Ausweis zeitweise offen':'';
  if(twin)twin.label='Rathaus und Bürgerbüro';else {
   const sourceURL=item.extraSources?.find(s=>s.specialHours?.some(h=>h.date===entries[0].from))?.sourceURL||item.sourceURL;
   rows.push({id,label,title:item.title,view:'openings',entries,extra,sourceURL});
  }
 }
 for(const c of data.poolIndoor?.closures||[])if(c.to>=today&&c.from<=end)rows.push({id:'pool-'+c.from,label:'Hallenbad',view:'pools',sourceURL:data.poolIndoor.sourceURL,entries:[{from:c.from,to:c.to,ranges:[]}]});
 // The weekly market is on Fridays; another weekday means it was moved.
 const moved=(data.events||[]).filter(e=>e.title==='Wochenmarkt'&&e.date>=today&&e.date<=end&&weekday(e.date)!==5).map(e=>e.date).sort();
 if(moved.length){const url=(data.articles||[]).find(a=>/wochenmarkt/i.test(a.title)&&a.sourceURL==='https://www.verl.de/aktuelles/wochenmarkt-zweimal-dienstags-statt-freitags.html')?.sourceURL;rows.push({id:'wochenmarkt',label:'Wochenmarkt',view:'events',url,source:'Stadt Verl',note:'statt freitags',entries:[...new Set(moved)].map(date=>({from:date,to:date}))});}
 return rows.sort((a,b)=>a.entries[0].from.localeCompare(b.entries[0].from));
}

// The coming Saturday and Sunday; if nothing is listed, the next weekend that has events.
export function weekendEvents(data,today,weeks=6){
 const listed=combinedEvents(data).map(e=>({...e,query:e.title})).filter(e=>e.date&&e.title&&e.title!=='Wochenmarkt'&&relevantToAudience(e));
 const day=weekday(today),saturday=day===0?shift(today,-1):shift(today,6-day);
 for(let week=0;week<weeks;week++){
  const dates=[shift(saturday,7*week),shift(saturday,7*week+1)].filter(d=>d>=today);
  const events=listed.filter(e=>dates.includes(e.date)).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')))
   .filter((e,i,all)=>all.findIndex(o=>o.date===e.date&&(o.title.toLowerCase().includes(e.title.toLowerCase())||e.title.toLowerCase().includes(o.title.toLowerCase())))===i);
  if(events.length)return {later:week>0,events};
 }
 return null;
}
