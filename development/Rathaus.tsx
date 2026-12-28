import {SourceCredit} from './SourceReference';
import React from 'react';
import {ArrowUpRight,Info} from 'lucide-react';
import {appLocale} from './language.mjs';
import {RATHAUS,RATHAUS_ALL,RATHAUS_CHECKED,rathausURL} from './rathaus.mjs';
import './rathaus.css';

export default function Rathaus(){
 const checked=new Date(RATHAUS_CHECKED+'T12:00:00Z').toLocaleDateString(appLocale(),{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Europe/Berlin'});
 return <div className="rathaus"><SourceCredit name="Stadt Verl"/>
  {RATHAUS.map(([title,entries]:any,i:number)=><section key={title} aria-labelledby={'rathaus-'+i}>
   <h3 id={'rathaus-'+i}>{title}</h3>
   <ul>{entries.map(([label,id]:any)=><li key={id}><a href={rathausURL(id)} target="_blank" rel="noreferrer"><span>{label}</span><ArrowUpRight size={18} aria-hidden="true"/></a></li>)}</ul>
  </section>)}
  <a className="outline-button" href={RATHAUS_ALL} target="_blank" rel="noreferrer">Alle Leistungen der Stadt <ArrowUpRight size={16} aria-hidden="true"/></a>
  <p className="source-note"><Info size={17} aria-hidden="true"/><span>Die Links führen zur Stadt Verl. Verl kompakt ist kein Angebot der Stadt.</span></p>
  <p className="small muted"><span>Links geprüft:</span> <time data-no-translate>{checked}</time></p>
 </div>
}
