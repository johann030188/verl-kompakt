import {SourceReference} from './SourceReference';
import {useState} from 'react';
import {ArrowRight,CalendarDays,Info} from 'lucide-react';
import {appLocale} from './language.mjs';
import {formatHourRanges} from './local-guide-utils.mjs';
import {soonNotices,weekendEvents} from './home-soon.mjs';
import './home-soon.css';

const day=(d:string)=>new Date(d+'T12:00:00').toLocaleDateString(appLocale(),{weekday:'short',day:'2-digit',month:'2-digit'});

export default function HomeSoon({data,today,onNavigate,onNotice,mode='all'}:any){
 const [expanded,setExpanded]=useState(false);
 const notices=soonNotices(data,today),weekend=weekendEvents(data,today);
 return <>
  {mode!=='weekend'&&notices.length>0&&<section className="home-soon" aria-labelledby="home-soon-heading">
   <h2 id="home-soon-heading"><Info size={20} aria-hidden="true"/><span>Bald wichtig</span></h2>
   <ul>{(expanded?notices:notices.slice(0,2)).map((row:any)=>{const Tag:any=row.url?'div':'button';return <li key={row.id}><Tag className={row.url?'home-notice-text':undefined} onClick={row.url?undefined:()=>onNotice?onNotice(row):onNavigate(row.view,row.view==='openings'?row.title:row.view==='events'?row.label:'')}>
    <strong>{row.label}</strong>
    {row.entries.map((e:any)=><span className="home-soon-line" key={e.from}><time dateTime={e.from} data-no-translate>{day(e.from)}{e.to!==e.from?' – '+day(e.to):''}</time>{row.note?<span>{row.note}</span>:e.ranges.length?<b data-no-translate>{formatHourRanges(e.ranges,appLocale())}</b>:<span>Geschlossen</span>}</span>)}
    {row.extra&&<span>{row.extra}</span>}
   </Tag><SourceReference name={row.source} href={row.sourceURL||row.url}/></li>})}</ul>{notices.length>2&&<button className="text-button" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?'Weniger anzeigen':'Alle anzeigen'}</button>}
  </section>}
  {mode!=='notices'&&weekend&&<section className="home-soon" aria-labelledby="home-weekend-heading">
   <h2 id="home-weekend-heading"><CalendarDays size={20} aria-hidden="true"/><span>Am Wochenende in Verl</span></h2>
   {weekend.later&&<p>Für das kommende Wochenende ist noch nichts eingetragen.</p>}
   <ul>{weekend.events.slice(0,3).map((e:any)=><li key={e.date+e.title}><button onClick={()=>onNavigate('events',e.query)}>
    <time dateTime={e.date} data-no-translate>{day(e.date)}{e.time?' · '+e.time:''}</time>
    <strong>{e.title}</strong>
    {e.location&&<span>{e.location}</span>}
   </button><SourceReference name={e.source||e.provider} href={e.sourceURL||e.url} label="Zur Veranstaltung"/></li>)}</ul>
   <button className="text-button" onClick={()=>onNavigate('events','')}>Mehr Termine <ArrowRight size={16} aria-hidden="true"/></button>
  </section>}
 </>;
}
