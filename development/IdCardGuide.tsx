import {SourceCredit} from './SourceReference';
import {AlertTriangle,ArrowUpRight,CheckCircle2,Clock,ListChecks,Phone,ShieldCheck} from 'lucide-react';
import {appLocale} from './language.mjs';
import {ID_CARD_PAGE,ID_CARD_ADOPTED,idCardState} from './id-card.mjs';
import './id-card.css';
// Kurze, belegte Checkliste nach der Personalausweis-Seite der Stadt Verl (Stand ID_CARD_ADOPTED).
// Antrag und Termin bleiben bei der Stadt: Die App verlinkt nur und übermittelt nichts.
const date=(s:string)=>s?new Date(s.length===10?s+'T12:00:00Z':s).toLocaleDateString(appLocale(),{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Europe/Berlin'}):'';
const Item=({children}:any)=><li><CheckCircle2 size={18} aria-hidden="true"/><span>{children}</span></li>;
export default function IdCardGuide({check,onOpenHours,headingLevel=2,id='id-card-guide'}:any){
 const state=idCardState(check);
 const H:any=headingLevel===3?'h3':'h2',G:any=headingLevel===3?'h4':'h3';
 return <section className="id-card-guide" aria-labelledby={id+'-title'}>
  <div className="id-card-head"><span className="circle-icon blue" aria-hidden="true"><ListChecks size={22}/></span><div><span className="eyebrow">Checkliste</span><H id={id+'-title'}>Personalausweis: kurz vorbereitet</H></div></div>
  <p className="id-card-lead">Der Antrag geht nur persönlich beim Bürgerservice im Rathaus Verl. Diese Liste fasst die Angaben der Stadt kurz zusammen und ersetzt sie nicht.</p>
  {state.kind==='changed'&&<p className="id-card-alert" role="status"><AlertTriangle size={18} aria-hidden="true"/><span>Die Stadt hat ihre Angaben zum Personalausweis seit der Übernahme geändert. Bitte die Stadtseite prüfen; maßgeblich sind die Angaben dort.</span></p>}
  <div className="id-card-groups">
   <div><G>Mitbringen</G><ul>
    <Item>Bisheriger Personalausweis oder Reisepass</Item>
    <Item>Geburtsurkunde, wenn der Ausweis verloren ist</Item>
    <Item>Digitales Passfoto: am Fototerminal im Rathaus (6,00 €) oder vom Fotogeschäft digital übermittelt. Papierfotos werden nicht mehr angenommen.</Item>
   </ul></div>
   <div><G>Für Kinder unter 16 Jahren zusätzlich</G><ul>
    <Item>Geburtsurkunde und gegebenenfalls das alte Ausweisdokument</Item>
    <Item>Einverständniserklärung und Ausweise der Sorgeberechtigten</Item>
    <Item>Ein sorgeberechtigter Elternteil muss dabei sein. Ab 6 Jahren kommt das Kind wegen der Fingerabdrücke mit.</Item>
    <Item>Besondere Sorgerechtsfälle stehen auf der Stadtseite.</Item>
   </ul></div>
   <div><G>Kosten</G><ul>
    <Item>46,00 € ab 24 Jahren (10 Jahre gültig)</Item>
    <Item>27,60 € unter 24 Jahren (6 Jahre gültig)</Item>
    <Item>10,00 € vorläufiger Personalausweis</Item>
    <Item>Gebührenfrei: Adresse ändern, PIN ändern, Online-Ausweisfunktion sperren</Item>
   </ul></div>
   <div><G>Dauer und Termin</G><ul>
    <Item>Bearbeitung: ca. 2 Wochen</Item>
    <Item>Außerhalb der Öffnungszeiten des Bürgerservice sind laut Stadt Terminvereinbarungen möglich.</Item>
    {!state.onlineBooking&&<Item>Eine Online-Terminbuchung ist für den Personalausweis bei der Stadt nicht hinterlegt.</Item>}
    <Item>Verloren oder gestohlen: bei der Polizei oder beim Bürgerservice melden und die Online-Ausweisfunktion sperren lassen.</Item>
   </ul></div>
  </div>
  <div className="id-card-actions">
   <SourceCredit name="Stadt Verl"/><a className="primary-button" href={ID_CARD_PAGE} target="_blank" rel="noreferrer"><span>Personalausweis bei der Stadt Verl</span><ArrowUpRight size={17} aria-hidden="true"/></a>
   {onOpenHours&&<button type="button" className="outline-button" onClick={onOpenHours}><Clock size={17} aria-hidden="true"/><span>Öffnungszeiten Bürgerservice</span></button>}
   <a className="outline-button" href="tel:+4952469610" aria-label="Stadt Verl anrufen: 05246 961-0"><Phone size={17} aria-hidden="true"/><span>Stadt Verl anrufen</span></a>
  </div>
  <p className={'id-card-source'+(state.kind==='ok'?'':' id-card-source-warn')}>{state.kind==='ok'?<ShieldCheck size={16} aria-hidden="true"/>:<AlertTriangle size={16} aria-hidden="true"/>}<span><span>Quelle: Serviceportal der Stadt Verl.</span> <span>Übernommen am</span> {date(ID_CARD_ADOPTED)}{state.checkedAt?<>. <span>Zuletzt abgeglichen am</span> {date(state.checkedAt)}</>:<>. <span>Noch nicht automatisch abgeglichen.</span></>}{state.kind==='stale'&&<> <span>Der Abgleich ist älter als drei Tage.</span></>}</span></p>
 </section>;
}
