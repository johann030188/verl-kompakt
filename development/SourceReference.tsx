import {useId} from 'react';
import {ArrowUpRight} from 'lucide-react';
import './source-reference.css';

const publisherNames: Record<string, string> = {
 'verl.de': 'Stadt Verl',
 'baeder.verl.de': 'Bäder Verl',
 'bibliothek.verl.de': 'Bibliothek Verl',
 'nw.de': 'Neue Westfälische',
 'die-glocke.de': 'Die Glocke',
 'radioguetersloh.de': 'Radio Gütersloh',
 'kreis-guetersloh.de': 'Kreis Gütersloh',
 'sportclub-verl.de': 'SC Verl',
 'tv-verl.de': 'TV Verl',
 'fly-verl.de': 'FLY Verl',
 'droste-haus.de': 'Droste-Haus',
 'schulministerium.nrw': 'Schulministerium NRW',
 'presseportal.de': 'Presseportal',
 'dwd.de': 'Deutscher Wetterdienst',
 'open-meteo.com': 'Open-Meteo',
 'haltestellenmonitor.vrr.de': 'moBiel / VRR',
 'mobiel.de': 'moBiel',
 'go-on-gbs.de': 'go.on',
 'ratsblick.de': 'Ratsblick',
 'datencenter.dfb.de': 'DFB',
};

export function originalURL(value?: string) {
 if (!value) return null;
 try {
  const url = new URL(value);
  return url.protocol === 'https:' && !url.username && !url.password ? url : null;
 } catch {
  return null;
 }
}

export function sourceName(value?: string, href?: string) {
 const explicit = typeof value === 'string' ? value.trim() : '';
 if (explicit) return explicit;
 const host = originalURL(href)?.hostname.replace(/^www\./, '');
 return host ? (Object.hasOwn(publisherNames, host) ? publisherNames[host] : host) : '';
}

export function SourceCredit({name, href, id}: {name?: string, href?: string, id?: string}) {
 const publisher = sourceName(name, href);
 if (!publisher) return null;
 return <small className="source-credit" id={id}><span>Quelle:</span>{' '}<bdi data-no-translate>{publisher}</bdi></small>;
}

export function OriginalLink({href, label = 'Zur offiziellen Information', className = '', describedBy}: {
 href?: string, label?: string, className?: string, describedBy?: string
}) {
 const url = originalURL(href);
 if (!url) return null;
 return <a className={('original-link ' + className).trim()} href={href} target="_blank" rel="noreferrer" aria-describedby={describedBy}>
  <span>{label}</span><ArrowUpRight size={15} aria-hidden="true"/>
 </a>;
}

export function SourceReference({name, href, label, link = true}: {
 name?: string, href?: string, label?: string, link?: boolean
}) {
 const id = useId();
 if (!sourceName(name, href)) return null;
 return <div className="source-reference">
  <SourceCredit name={name} href={href} id={id}/>
  {link && <OriginalLink href={href} label={label} describedBy={id}/>}
 </div>;
}
