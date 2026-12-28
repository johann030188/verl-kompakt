import {SourceCredit} from './SourceReference';
import {ArrowUpRight, CheckCircle2, Clock, ListChecks, ShieldCheck} from 'lucide-react';
import {appLocale} from './language.mjs';
import {PASSPORT_CHECKED_ON, PASSPORT_SOURCES} from './passport-source.mjs';
import './id-card.css';

const Item = ({children}: any) => <li><CheckCircle2 size={18} aria-hidden="true"/><span>{children}</span></li>;

export default function PassportGuide({onOpenHours, headingLevel = 2, id = 'passport-guide'}: any) {
  const Heading = headingLevel === 3 ? 'h3' : 'h2', Group = headingLevel === 3 ? 'h4' : 'h3';
  const date = new Date(PASSPORT_CHECKED_ON + 'T12:00:00Z').toLocaleDateString(appLocale(), {
    day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin',
  });
  return <section id={id} className="id-card-guide" aria-labelledby={id + '-title'}>
    <div className="id-card-head"><span className="circle-icon blue" aria-hidden="true"><ListChecks size={22}/></span><div><span className="eyebrow">Checkliste</span><Heading id={id + '-title'}>Reisepass: kurz vorbereitet</Heading></div></div>
    <p className="id-card-lead">Den Reisepass beantragst du persönlich beim Bürgerservice. Anträge und Termine laufen direkt über die Stadt Verl.</p>
    <div className="id-card-groups">
      <div><Group>Mitbringen</Group><ul>
        <Item>Bisheriger Personalausweis oder Reisepass</Item>
        <Item>Digitales Passfoto: am Fototerminal im Rathaus (6,00 €) oder vom Fotogeschäft digital übermittelt. Papierfotos werden nicht mehr angenommen.</Item>
        <Item>Bei neuer deutscher Staatsangehörigkeit: Einbürgerungsurkunde oder Vertriebenenausweis.</Item>
      </ul></div>
      <div><Group>Reisepass für Kinder</Group><ul>
        <Item>Seit dem 1. Januar 2024 werden keine Kinderreisepässe mehr ausgestellt oder verlängert. Je nach Reiseziel braucht das Kind einen regulären Reisepass oder Personalausweis.</Item>
        <Item>Vorhandene Kinderreisepässe bleiben grundsätzlich bis zum Ablauf gültig. Prüfe, ob das Kind auf dem Foto erkennbar ist und das Reiseziel den Pass anerkennt.</Item>
        <Item>Geburtsurkunde, gegebenenfalls den alten Ausweis sowie Körpergröße und Augenfarbe des Kindes bereithalten.</Item>
        <Item>Mindestens ein sorgeberechtigter Elternteil kommt mit. Bei gemeinsamem Sorgerecht: Zustimmung beider und ihre Ausweise oder Pässe mitbringen.</Item>
        <Item>Ab 6 Jahren kommt das Kind wegen der Fingerabdrücke mit. Bei jüngeren Kindern und besonderen Sorgerechtsfällen bitte vorher beim Bürgerservice nachfragen.</Item>
      </ul></div>
      <div><Group>Kosten</Group><ul>
        <Item>70,00 € ab 24 Jahren (10 Jahre gültig)</Item>
        <Item>37,50 € unter 24 Jahren (6 Jahre gültig)</Item>
        <Item>Expressverfahren: 32,00 € zusätzlich.</Item>
      </ul></div>
      <div><Group>Dauer und Termin</Group><ul>
        <Item>Laut Reisepass-Seite der Stadt: 7–8 Wochen, im Expressverfahren 4–7 Tage. Bitte vor der Reise aktuell bei der Stadt prüfen.</Item>
        <Item>Infos zu Ausnahmen und zum vorläufigen Reisepass stehen auf der Stadtseite.</Item>
      </ul></div>
    </div>
    <div className="id-card-actions">
      <SourceCredit name="Stadt Verl"/><a className="primary-button" href={PASSPORT_SOURCES.passport} target="_blank" rel="noreferrer"><span>Reisepass bei der Stadt Verl</span><ArrowUpRight size={17} aria-hidden="true"/></a>
      <a className="outline-button" href={PASSPORT_SOURCES.child} target="_blank" rel="noreferrer"><span>Infos zum früheren Kinderreisepass</span><ArrowUpRight size={17} aria-hidden="true"/></a>
      {onOpenHours && <button type="button" className="outline-button" onClick={onOpenHours}><Clock size={17} aria-hidden="true"/><span>Öffnungszeiten Bürgerservice</span></button>}
    </div>
    <p className="id-card-source"><ShieldCheck size={16} aria-hidden="true"/><span><span>Quelle: Serviceportal der Stadt Verl.</span> <span>Redaktionell geprüft am</span> <time dateTime={PASSPORT_CHECKED_ON}>{date}</time>.</span></p>
  </section>;
}
