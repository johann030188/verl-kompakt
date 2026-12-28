import {SourceCredit} from './SourceReference';
import React,{useEffect} from 'react';
import {ArrowRight,ArrowUpRight,ChevronDown,Info,Phone,ShieldCheck} from 'lucide-react';
import {appLocale} from './language.mjs';
import {linkIssue} from './opening-directory.mjs';
import './verl-abc.css';

// Verl von A bis Z: eigene Kurztexte mit Links zu den Originalseiten, gruppiert nach Lebensbereichen.
export const ABC_GROUPS=['Familie & Bildung','Freizeit & Gemeinschaft','Gesundheit, Alter & Pflege','Umwelt & Abfall','Unterwegs','Rathaus & Alltag'];
const safeURL=(value:any)=>typeof value==='string'&&/^https:\/\//i.test(value)?value:null;
const checked=(s:any)=>s&&Number.isFinite(Date.parse(s))?new Date(s).toLocaleDateString(appLocale(),{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Europe/Berlin'}):'—';

export default function VerlABC({data,links=null,focus='',onNavigate=()=>{}}:any){
 const items=(Array.isArray(data?.items)?data.items:[]).filter((x:any)=>x?.id&&x.title&&Array.isArray(x.links));
 useEffect(()=>{if(!focus)return;const el=document.getElementById(focus==='bildung'?'abc-group-0':focus);if(!el)return;if(el instanceof HTMLDetailsElement)el.open=true;const t=setTimeout(()=>el.scrollIntoView({block:'start',behavior:'auto'}),60);return()=>clearTimeout(t);},[focus,items.length]);
 if(!items.length)return <p className="empty-state">Die Übersicht konnte gerade nicht geladen werden.</p>;
 return <section className="verl-abc" aria-labelledby="verl-abc-title">
  <p className="abc-lead" id="verl-abc-title">Wichtige Anlaufstellen im Alltag: Kita, Schule, Vereine, Kirchen, Pflege, Entsorgung und mehr. Tippe auf ein Thema für Details. Aktuelle Angaben stehen auf den verlinkten Seiten.</p>
  <nav className="abc-jump" aria-label="Bereiche">{ABC_GROUPS.filter(g=>items.some((x:any)=>x.group===g)).map(g=><a key={g} href={'#abc-group-'+ABC_GROUPS.indexOf(g)} onClick={e=>{e.preventDefault();document.getElementById('abc-group-'+ABC_GROUPS.indexOf(g))?.scrollIntoView({block:'start'})}}>{g}</a>)}</nav>
  {ABC_GROUPS.map((g,gi)=>{const rows=items.filter((x:any)=>x.group===g);if(!rows.length)return null;return <section className="abc-group" key={g} id={'abc-group-'+gi} aria-labelledby={'abc-group-title-'+gi}>
   <h3 id={'abc-group-title-'+gi}>{g}</h3>
   <div className="abc-list">{rows.map((x:any)=>{const issue=x.links.some((l:any)=>linkIssue(links,l.url));return <details key={x.id} id={x.id} className={'abc-entry'+(focus===x.id?' is-focus':'')} open={focus===x.id||focus==='bildung'&&['abc-schulen','abc-kitas','abc-ogs'].includes(x.id)||undefined}>
    <summary><strong>{x.title}</strong><ChevronDown size={20} aria-hidden="true"/></summary>
    <div className="abc-body">
     <p>{x.description}</p>
     {Array.isArray(x.facts)&&x.facts.length>0&&<ul className="abc-facts">{x.facts.map((f:string)=><li key={f}>{f}</li>)}</ul>}
     <div className="abc-actions">
      {x.links.map((l:any,i:number)=>safeURL(l.url)&&<div key={l.url} className="abc-source"><SourceCredit href={l.url}/><a className={i===0?'primary-button':'outline-button'} href={l.url} target="_blank" rel="noreferrer">{l.label} <ArrowUpRight size={16} aria-hidden="true"/></a></div>)}
      {typeof x.phone==='string'&&/^[+\d\s()/–-]+$/.test(x.phone)&&<a className="outline-button" href={'tel:'+x.phone.replace(/[^+\d]/g,'')}><Phone size={16} aria-hidden="true"/><span data-no-translate>{x.phone}</span></a>}
      {x.app?.tab&&<button type="button" className="text-button" onClick={()=>onNavigate(x.app.tab)}>{x.app.label} <ArrowRight size={16} aria-hidden="true"/></button>}
     </div>
     {issue&&<p className="source-note warn"><Info size={14}/><span>Mindestens ein Link war zuletzt mehrere Tage nicht erreichbar. Bitte die Angaben direkt beim Anbieter prüfen.</span></p>}
     <p className="local-source-note"><ShieldCheck size={16}/><span>Angaben geprüft: <time data-no-translate>{checked(x.checkedAt)}</time></span></p>
    </div>
   </details>})}</div>
  </section>})}
  <p className="small muted">Kein offizielles Angebot der Stadt Verl. Verl kompakt übernimmt keine vollständigen Verzeichnisse, sondern verlinkt die Originalseiten.</p>
 </section>;
}
