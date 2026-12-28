import {SourceReference} from './SourceReference';
import {ArrowUpRight,BookOpen,Info,Landmark,MapPin,Newspaper,ScrollText,ShieldCheck} from 'lucide-react';
import {appLocale} from './language.mjs';
import {historyGuide,historyLinkCheck} from './history-guide.mjs';
import guideData from './history-guide.json';
import './history-guide.css';

const ICONS:any={chronik:ScrollText,rundgang:MapPin,stadtarchiv:Landmark,archivportal:BookOpen,glocke:Newspaper};
const dateOnly=(s:string)=>new Date(/^\d{4}-\d{2}-\d{2}$/.test(s)?s+'T12:00:00Z':s).toLocaleDateString(appLocale(),{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Europe/Berlin'});
const dateTime=(s:string)=>new Date(s).toLocaleString(appLocale(),{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'});

// Verl früher: drei belegte Stationen in eigenen Worten und die wichtigsten Wege zu Stadtarchiv, Stadtrundgang
// und alten Zeitungen. Der Prüfstand nennt nur, was tatsächlich geprüft wurde.
export function HistoryGuide({links}:{links?:any}){
 const guide=historyGuide(guideData);
 const check=historyLinkCheck(guide,links);
 return <>
  <section className="history-stations" aria-labelledby="history-stations-title">
   <div className="section-heading"><h2 id="history-stations-title">Stationen der Stadtgeschichte</h2></div>
   <ol className="history-station-list">
    {guide.stations.map((s:any)=><li key={s.id}>
     <span className="history-year">{s.approx&&<span>um</span>}{s.approx&&' '}<span data-no-translate>{s.year}</span></span>
     <div><h3><MapPin size={17} aria-hidden="true"/><span>{s.place}</span></h3><p>{s.text}</p></div>
    </li>)}
   </ol>
   {guide.chronicleURL&&<p className="source-note history-source"><ShieldCheck size={14} aria-hidden="true"/><span><span>Kurzfassung in eigenen Worten nach der</span>{' '}<a href={guide.chronicleURL} target="_blank" rel="noreferrer">Stadtchronik der Stadt Verl</a>{guide.checkedAt&&<>{' · '}<span>geprüft am</span>{' '}<time dateTime={guide.checkedAt} data-no-translate>{dateOnly(guide.checkedAt)}</time></>}</span></p>}
  </section>
  <section className="history-links-section" aria-labelledby="history-links-title">
   <div className="section-heading"><h2 id="history-links-title">Weiter in die Geschichte eintauchen</h2></div>
   <div className="link-cards history-links">{guide.links.map((l:any)=>{const Icon=ICONS[l.id]||ArrowUpRight,issue=check.issues[l.id];return <article className="history-source-entry" key={l.id}><Icon aria-hidden="true"/><div><strong>{l.id==='stadtarchiv'?'Stadtarchiv Verl':l.title}</strong>{l.regional&&<em className="history-badge">Regionale Quelle</em>}<span className="history-link-text">{l.text}</span>{issue&&<small className="history-link-issue"><Info size={13} aria-hidden="true"/><b>{issue.status==='gone'?'Seite derzeit nicht auffindbar':'Seite zuletzt mehrere Tage nicht erreichbar'}</b>{' '}<i data-no-translate>({dateOnly(issue.since)})</i></small>}<SourceReference name={l.source} href={l.url} label={l.id==='stadtarchiv'?'Übersicht zum Stadtarchiv Verl':'Zur offiziellen Information'}/></div></article>})}</div>
   {check.mode==='auto'&&<p className="source-note"><ShieldCheck size={14} aria-hidden="true"/><span>Links automatisch geprüft:</span>{' '}<time dateTime={check.at} data-no-translate>{dateTime(check.at)}</time></p>}
   {check.mode==='manual'&&<p className="source-note"><ShieldCheck size={14} aria-hidden="true"/><span>Links von Hand geprüft am</span>{' '}<time dateTime={check.at} data-no-translate>{dateOnly(check.at)}</time></p>}
  </section>
 </>;
}
