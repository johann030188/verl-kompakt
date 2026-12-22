import React from 'react';
import {ArrowUpRight,BookOpen,Info,MapPin,Package} from 'lucide-react';
import {LIBRARY,BOOKSHELVES} from './discovery.mjs';
export default function Market(){
 return <div className="market-section">
  <div className="market-provider-grid">
   <article className="market-provider" data-finding="library-things">
    <h3><Package size={20} aria-hidden="true"/> <span>Bibliothek der Dinge</span></h3>
    <p>Mit einem gültigen Bibliotheksausweis kann man auch Dinge wie Spiele oder Geräte ausleihen.</p>
    <p className="market-address"><MapPin size={17} aria-hidden="true"/><span><strong>Bibliothek Verl</strong><br/><span data-no-translate>{LIBRARY.address}</span></span></p>
    <a className="text-button" href={LIBRARY.lending} target="_blank" rel="noreferrer">Zur Bibliothek der Dinge <ArrowUpRight size={17}/></a>
   </article>
   <article className="market-provider" data-finding="bookshelves">
    <h3><BookOpen size={20} aria-hidden="true"/> <span>Offene Bücherschränke</span></h3>
    <p>In offenen Bücherschränken kann man kostenlos Bücher mitnehmen oder gut erhaltene Bücher hineinstellen, ohne Ausweis.</p>
    <ul className="bookshelf-list">{BOOKSHELVES.items.map((x:any)=><li key={x.district}><strong data-no-translate>{x.district}</strong><span data-no-translate>{x.place}</span>{x.note&&<small>{x.note}</small>}</li>)}</ul>
    <a className="text-button" href={BOOKSHELVES.source} target="_blank" rel="noreferrer">Seniorenwegweiser der Stadt (PDF, Seite 22) <ArrowUpRight size={17}/></a>
    <a className="text-button" href={BOOKSHELVES.news} target="_blank" rel="noreferrer">Stadtmeldung zum Bücherschrank am Bühlbusch <ArrowUpRight size={17}/></a>
   </article>
  </div>
  <p className="source-note"><Info size={17} aria-hidden="true"/><span>Die Standorte entsprechen dem Seniorenwegweiser Juli bis Dezember 2026. Für Sende ist dort kein Bücherschrank genannt.</span></p>
 </div>
}
