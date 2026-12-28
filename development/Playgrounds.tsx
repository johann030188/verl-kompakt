import {SourceCredit} from './SourceReference';
import React,{useEffect} from 'react';
import {ArrowUpRight,Info,MapPin} from 'lucide-react';
import {PLAYGROUND_DISTRICTS,PLAYGROUND_SOURCES,playgroundPage,playgroundsIn,routeLink} from './playgrounds.mjs';

export default function Playgrounds({focus=''}:{focus?:string}){
 // Treffer aus der App-Suche: passenden Ortsteil öffnen und zum Platz springen.
 useEffect(()=>{if(!focus)return;const card=document.getElementById('spielplatz-'+focus);if(!card)return;const group=card.closest('details');if(group)group.open=true;const frame=requestAnimationFrame(()=>requestAnimationFrame(()=>{card.scrollIntoView({block:'start'});card.focus({preventScroll:true})}));return()=>cancelAnimationFrame(frame)},[focus]);
 return <div className="playgrounds">
  <p className="playground-rules"><Info size={18} aria-hidden="true"/><span>Öffentlich und kostenlos. Laut Stadt täglich von 7 bis 20 Uhr geöffnet.</span></p>
  {PLAYGROUND_DISTRICTS.map((district:string)=>{const list=playgroundsIn(district);return <details className="playground-district" key={district} data-district={district}>
   <summary><h3 data-no-translate>{district}</h3><span className="playground-count">{list.length}</span></summary>
   <ul>{list.map((x:any)=><li key={x.id} id={'spielplatz-'+x.id} tabIndex={-1} className={focus===x.id?'playground focused':'playground'}>
    <h4><span data-no-translate>{x.name}</span>{x.label&&<small>{x.label}</small>}</h4>
    <p className="playground-address"><MapPin size={16} aria-hidden="true"/><span data-no-translate>{x.address}</span></p>
    {x.note&&<p className="playground-note">{x.note}</p>}
    <ul className="playground-features">{x.features.map((f:string)=><li key={f}>{f}</li>)}</ul>
    <SourceCredit name="Stadt Verl"/><div className="playground-links">
     {x.page?<a className="text-button" href={playgroundPage(x)} target="_blank" rel="noreferrer">Städtische Detailseite <ArrowUpRight size={16}/></a>
      :<a className="text-button" href={PLAYGROUND_SOURCES.report} target="_blank" rel="noreferrer"><span>Spielplatzbericht der Stadt (PDF)</span><small><span>Seite</span> <span data-no-translate>{x.reportPages}</span></small></a>}
     {x.geo&&<a className="text-button" href={routeLink(x)} target="_blank" rel="noreferrer" data-direct-link>Route in Google Maps <ArrowUpRight size={16}/></a>}
    </div>
   </li>)}</ul>
  </details>})}
  <p className="source-note"><Info size={17} aria-hidden="true"/><span><span>Geprüft am 22.12.2026.</span> <span>Der Spielplatz im Freibad fehlt, weil er Eintritt kostet. Die Route führt zur Kartenmarke der Stadt.</span></span></p>
  <p className="playground-sources"><a className="text-button" href={PLAYGROUND_SOURCES.overview} target="_blank" rel="noreferrer">Spielplätze bei der Stadt Verl <ArrowUpRight size={16}/></a><a className="text-button" href={PLAYGROUND_SOURCES.report} target="_blank" rel="noreferrer">Spielplatzbedarfsbericht 2026 (PDF) <ArrowUpRight size={16}/></a></p>
 </div>
}
