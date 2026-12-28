import {SourceCredit} from './SourceReference';
import React from 'react';
import {ArrowUpRight,BookOpen,Info,MapPin,Package,Recycle} from 'lucide-react';
import {LIBRARY,BOOKSHELVES} from './discovery.mjs';
import {SECONDHAND_URL} from './rathaus.mjs';
export default function Market(){
 return <div className="market-section">
  <div className="market-provider-grid">
   <article className="market-provider" data-finding="library-things">
    <h3><Package size={20} aria-hidden="true"/> <span>Bibliothek der Dinge</span></h3>
    <p>Mit einem gültigen Bibliotheksausweis kann man auch Dinge wie Spiele oder Geräte ausleihen.</p>
    <p className="market-address"><MapPin size={17} aria-hidden="true"/><span><strong>Bibliothek Verl</strong><br/><span data-no-translate>{LIBRARY.address}</span></span></p>
    <SourceCredit name="Bibliothek Verl"/><a className="text-button" href={LIBRARY.lending} target="_blank" rel="noreferrer">Zur Bibliothek der Dinge <ArrowUpRight size={17}/></a>
   </article>
   <article className="market-provider" data-finding="bookshelves">
    <h3><BookOpen size={20} aria-hidden="true"/> <span>Offene Bücherschränke</span></h3>
    <p>In offenen Bücherschränken kann man kostenlos Bücher mitnehmen oder gut erhaltene Bücher hineinstellen, ohne Ausweis.</p>
    <ul className="bookshelf-list">{BOOKSHELVES.items.map((x:any)=><li key={x.district}><strong data-no-translate>{x.district}</strong><span data-no-translate>{x.place}</span>{x.note&&<small>{x.note}</small>}</li>)}</ul>
    <SourceCredit name="Stadt Verl"/><a className="text-button" href={BOOKSHELVES.source} target="_blank" rel="noreferrer">Seniorenwegweiser der Stadt (PDF, Seite 22) <ArrowUpRight size={17}/></a>
    <a className="text-button" href={BOOKSHELVES.news} target="_blank" rel="noreferrer">Stadtmeldung zum Bücherschrank am Bühlbusch <ArrowUpRight size={17}/></a>
   </article>
   <article className="market-provider" data-finding="secondhand">
    <h3><Recycle size={20} aria-hidden="true"/> <span>Gebrauchtwarenkaufhaus</span></h3>
    <p>Gut erhaltene Dinge kann man samstags von 8 bis 13 Uhr am Wertstoffhof abgeben. Eine Abholung kann man bei der Stadt anmelden.</p>
    <p className="market-address"><MapPin size={17} aria-hidden="true"/><span><strong>Wertstoffhof</strong><br/><span data-no-translate>Ewersweg 5</span></span></p>
    <p className="small muted">Laut Stadt Verl, geprüft am 22.12.2026.</p>
    <SourceCredit name="Stadt Verl"/><a className="text-button" href={SECONDHAND_URL} target="_blank" rel="noreferrer">Abgabe und Abholung bei der Stadt <ArrowUpRight size={17}/></a>
   </article>
  </div>
  <p className="source-note"><Info size={17} aria-hidden="true"/><span>Die Standorte entsprechen dem Seniorenwegweiser Juli bis Dezember 2026. Für Sende ist dort kein Bücherschrank genannt.</span></p>
 </div>
}
