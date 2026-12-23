import {useEffect,useRef,useState} from 'react';
import {Clock,ArrowUpRight,Bookmark,Info,Phone,Mail,Copy} from 'lucide-react';
import {appLocale} from './language.mjs';
import {DIRECTORY_SECTIONS,FOOD_GROUP,FOOD_CATEGORIES,openingDirectory,findDirectoryPlaces,hasDirectoryCategory,safeDirectoryURL,directoryMailOptions} from './opening-directory.mjs';
import {DeliveryStatus} from './LocalPlaces';
import {DAYS,openingState,formatHourRanges,upcomingDeviations} from './local-guide-utils.mjs';
const ranges=(rs:any)=>formatHourRanges(rs,appLocale());
const day=(s:string)=>new Date(s+'T12:00:00Z').toLocaleDateString(appLocale(),{weekday:'short',day:'2-digit',month:'2-digit',timeZone:'Europe/Berlin'});
const date=(s:string)=>new Date(s.length===10?s+'T12:00:00':s).toLocaleDateString(appLocale(),{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Europe/Berlin'});
const labels:Record<string,string>={'Anrufen':'Позвонить','Homepage':'Главная страница','E-Mail schreiben':'Написать письмо','Mail-App des Geräts':'Почтовое приложение устройства','Gmail im Browser':'Gmail в браузере','Outlook im Browser':'Outlook в браузере','Adresse kopieren':'Копировать адрес','E-Mail-Adresse kopiert.':'Адрес скопирован.','Die Adresse ist markiert. Du kannst sie manuell kopieren.':'Адрес выделен. Вы можете скопировать его вручную.','Welche Geräte-App sich öffnet, hängt von deinen Einstellungen ab. Du kannst auch Webmail wählen oder die Adresse kopieren.':'Почтовое приложение зависит от настроек устройства. Можно открыть веб-почту или скопировать адрес.','Telefonnummer nicht bestätigt. Bitte prüfe die verlinkte Quelle.':'Номер телефона не подтверждён:','Essen & Trinken':'Еда и напитки','Restaurantfilter':'Фильтры ресторанов','Bestellmöglichkeit':'Варианты заказа','Alle Orte':'Все места','Nur bestätigte Lieferung':'Только с подтверждённой доставкой','Nur bestätigte Abholung':'Только с подтверждённым самовывозом','Speisekarte':'Меню','Reservierung oder Bestellung':'Бронирование или заказ','Originalquelle':'Источник'};
const t=(key:string)=>appLocale()==='ru-RU'?(labels[key]||key):key;

function MailChoices({email,name}:any){
 const options=directoryMailOptions(email);
 const [copy,setCopy]=useState('');
 const input=useRef<HTMLInputElement>(null);
 if(!options)return null;
 const copyAddress=async()=>{
  try{
   if(typeof navigator.clipboard?.writeText!=='function')throw new Error('clipboard unavailable');
   await navigator.clipboard.writeText(options.address);
   setCopy(t('E-Mail-Adresse kopiert.'));
  }catch{
   input.current?.focus();input.current?.select();input.current?.setSelectionRange(0,options.address.length);
   setCopy(t('Die Adresse ist markiert. Du kannst sie manuell kopieren.'));
  }
 };
 return <details className="directory-mail-choice">
 <summary><Mail size={17} aria-hidden="true"/><span>{t('E-Mail schreiben')}</span></summary>
 <p className="small">{t('Welche Geräte-App sich öffnet, hängt von deinen Einstellungen ab. Du kannst auch Webmail wählen oder die Adresse kopieren.')}</p>
 <div className="directory-mail-links">
 <a className="outline-button" href={options.app}>{t('Mail-App des Geräts')}</a>
 <a className="outline-button" href={options.gmail} target="_blank" rel="noopener noreferrer">{t('Gmail im Browser')}<ArrowUpRight size={14} aria-hidden="true"/></a>
 <a className="outline-button" href={options.outlook} target="_blank" rel="noopener noreferrer">{t('Outlook im Browser')}<ArrowUpRight size={14} aria-hidden="true"/></a>
 </div>
 <div className="directory-copy-row">
 <input type="text" readOnly value={options.address} ref={input} aria-label={'E-Mail: '+name} data-no-translate/>
 <button className="text-button" type="button" onClick={()=>void copyAddress()}><Copy size={15} aria-hidden="true"/>{t('Adresse kopieren')}</button>
 </div>
 <div role="status" className="small" aria-live="polite">{copy}</div>
 </details>;
}
function RestaurantExtras({item}:any){
 const menu=safeDirectoryURL(item.menuURL),booking=safeDirectoryURL(item.bookingURL);
 return <section className="directory-restaurant-extras">
 {(menu||booking)&&<div className="opening-links">
 {menu&&<a className="text-button" href={menu} target="_blank" rel="noreferrer">{t('Speisekarte')}<ArrowUpRight size={16} aria-hidden="true"/></a>}
 {booking&&<a className="text-button" href={booking} target="_blank" rel="noreferrer">{t('Reservierung oder Bestellung')}<ArrowUpRight size={16} aria-hidden="true"/></a>}
 </div>}
 {Array.isArray(item.kitchenWeek)&&item.kitchenWeek.length===7&&<details><summary>Gesonderte Küchenzeiten</summary><div className="opening-week">{DAYS.map((d:string,i:number)=><div key={d}><strong>{d}</strong><span>{ranges(item.kitchenWeek[i])}</span></div>)}</div></details>}
 {(item.delivery||item.pickup)&&<DeliveryStatus restaurant={item}/>}
 </section>;
}
const directoryView=(value:any={})=>({
 limit:Number.isFinite(value?.limit)?Math.max(12,Math.min(240,Math.trunc(value.limit))):12,
 cuisine:typeof value?.cuisine==='string'?value.cuisine:'Alle',
 foodService:['delivery','pickup'].includes(value?.foodService)?value.foodService:'Alle',
 onlyFavorites:value?.onlyFavorites===true
});
export default function OpeningHours({data,restaurants,links,focusSpecial=false,query='',initialGroup='Alle',onGroupChange,initialView,onViewChange,onClearQuery}:any) {
 const [group,setGroup]=useState(initialGroup),[view,setView]=useState(()=>directoryView(initialView)),[favorites,setFavorites]=useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem('verl-opening-favorites')||'[]')}catch{return []}}),[now,setNow]=useState(new Date());
 const {limit,cuisine,foodService,onlyFavorites}=view;
 useEffect(()=>{setGroup(initialGroup)},[initialGroup]);
 const restored=directoryView(initialView);
 useEffect(()=>{setView(directoryView(restored))},[restored.limit,restored.cuisine,restored.foodService,restored.onlyFavorites,initialGroup]);
 useEffect(()=>{if(!initialView)setView(v=>({...v,limit:12}))},[query]);
 const changeView=(changes:any)=>{const next=directoryView({...view,...changes});setView(next);onViewChange?.(next);return next;};
 const chooseGroup=(next:string)=>{
   // Eine neue Kategorie zeigt immer alle ihre Orte, nicht nur die zum früheren Suchbegriff passenden.
   if(query)onClearQuery?.();
   setGroup(next);
   const reset=changeView({limit:12,cuisine:'Alle',foodService:'Alle'});
   onGroupChange?.(next,reset);
 };
 useEffect(()=>{const t=setInterval(()=>setNow(new Date()),60000);return()=>clearInterval(t)},[]);
 const toggle=(id:string)=>{const n=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];setFavorites(n);try{localStorage.setItem('verl-opening-favorites',JSON.stringify(n))}catch{}};
 const entries=openingDirectory(data,restaurants,links),groups=DIRECTORY_SECTIONS.map(s=>({...s,groups:s.groups.filter(g=>entries.some(x=>hasDirectoryCategory(x,g)))})).filter(s=>s.groups.length);
 const isFood=group===FOOD_GROUP||group==='Restaurants';
 const cuisines=[...new Set(entries.filter((x:any)=>x.category==='Restaurants').map((x:any)=>x.cuisine).filter(Boolean))].sort() as string[];
 const items=findDirectoryPlaces(entries,{group,query}).filter((x:any)=>(!onlyFavorites||favorites.includes(x.id))&&(!isFood||(cuisine==='Alle'||x.cuisine===cuisine)&&(foodService==='Alle'||foodService==='delivery'&&x.delivery?.available===true||foodService==='pickup'&&x.pickup?.available===true)));

 // A search hit for one place (e.g. "ewims" -> Evim's) opens that card and brings it into view,
 // instead of leaving it below the filters.
 const listRef=useRef<HTMLDivElement>(null),focusKey=(v:any)=>String(v||'').toLocaleLowerCase('de').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[’'`´]/g,'').replace(/\s+/g,' ').trim();
 const focusTarget=(()=>{const q=focusKey(query);if(!q)return '';const exact=items.find((x:any)=>focusKey(x.title)===q);return exact?.id||(items.length===1?items[0].id:'');})();
 useEffect(()=>{if(!focusTarget)return;const t=setTimeout(()=>{const el=listRef.current?.querySelector<HTMLElement>(`[data-place="${CSS.escape(focusTarget)}"]`);if(!el)return;const d=el.querySelector('details.opening-entry') as HTMLDetailsElement|null;if(d)d.open=true;(focusSpecial?el.querySelector('.opening-deviations')||el:el).scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});// Wer noch im Suchfeld tippt, behält den Fokus; sonst klappt die Eingabetaste die Karte wieder zu.
 if(document.activeElement?.id!=='global-search-input')(el.querySelector('summary') as HTMLElement|null)?.focus({preventScroll:true});},120);return()=>clearTimeout(t)},[focusTarget,focusSpecial]);
 return <section className="opening-section directory-compact">
 <div className="directory-controls"><label><strong>Kategorie</strong><select value={group} onChange={e=>chooseGroup(e.target.value)}><option value="Alle">Alle Kategorien</option>{entries.some((x:any)=>FOOD_CATEGORIES.includes(x.category))&&<option value={FOOD_GROUP}>{t(FOOD_GROUP)}</option>}{groups.map(s=><optgroup key={s.title} label={s.title}>{s.groups.map(g=><option key={g} value={g}>{g}</option>)}</optgroup>)}</select></label><button className="outline-button" aria-pressed={onlyFavorites} onClick={()=>{if(query)onClearQuery?.();changeView({onlyFavorites:!onlyFavorites,limit:12})}}><Bookmark size={16}/>Meine Orte</button></div>
 <div className="directory-shortcuts" role="group" aria-label="Beliebte Kategorien">{['Secondhand & Schnäppchen','Räume & Säle mieten','Apotheken'].map(g=><button type="button" className="outline-button" key={g} aria-pressed={group===g} onClick={()=>chooseGroup(group===g?'Alle':g)}>{g}</button>)}</div>
 {isFood&&cuisines.length>0&&<details className="directory-food-filters"><summary>{t('Restaurantfilter')}</summary><div className="directory-controls">
 <label><strong>Küche</strong><select value={cuisine} onChange={e=>changeView({cuisine:e.target.value,limit:12})}><option value="Alle">Alle Küchen</option>{cuisines.map(x=><option key={x} value={x}>{x}</option>)}</select></label>
 <label><strong>{t('Bestellmöglichkeit')}</strong><select value={foodService} onChange={e=>changeView({foodService:e.target.value,limit:12})}><option value="Alle">{t('Alle Orte')}</option><option value="delivery">{t('Nur bestätigte Lieferung')}</option><option value="pickup">{t('Nur bestätigte Abholung')}</option></select></label>
 </div></details>}
 <p className="directory-count"><strong data-no-translate>{items.length}</strong> <span>{items.length===1?'Ort in dieser Auswahl':'Orte in dieser Auswahl'}</span></p>
 <div className="opening-grid" ref={listRef}>{items.slice(0,limit).map((item:any)=>{const state=openingState(item,now),library=item.openLibraryWeek&&openingState(item,now,true),deviations=upcomingDeviations(item,state.date);const published=Array.isArray(item.week)&&item.week.some((x:any)=>Array.isArray(x)&&x.length);
 const line=item.availabilityLabel||(!published?(item.hoursKind==='practice'?'Sprechzeiten nicht bestätigt':'Öffnungszeiten nicht bestätigt'):item.hoursKind==='practice'?'Reguläre Sprechzeiten · Details öffnen':state.label);
 return <article className="opening-card directory-place" key={item.id} data-place={item.id}><details className="opening-entry"><summary><span><h2 data-no-translate>{item.title}</h2><small>{item.cuisine||item.category}<span data-no-translate>{item.address?' · '+item.address:''}</span></small><small className="opening-entry-status">{line}{published&&state.ranges?.length&&(!state.stale||state.partial)&&item.status!=='error'&&<span data-no-translate>{' · '+(state.partial?state.ranges.map((r:any)=>r[1]?ranges([r]):(appLocale()==='ru-RU'?'с ':'ab ')+r[0]).join(' · '):ranges(state.ranges))}</span>}</small>{state.note&&<small className="opening-restriction">{state.note}</small>}</span></summary>
 <div className="directory-actions">
 {item.callHref&&<a className="outline-button" href={item.callHref} aria-label={t('Anrufen')+': '+item.title+' · '+item.contact.phone}><Phone size={16} aria-hidden="true"/> {t('Anrufen')}</a>}
 {item.routeURL&&<a className="outline-button" href={item.routeURL} target="_blank" rel="noreferrer">Route <ArrowUpRight size={16} aria-hidden="true"/></a>}
 {item.websiteURL?<a className="outline-button" href={item.websiteURL} target="_blank" rel="noreferrer">Website <ArrowUpRight size={16} aria-hidden="true"/></a>:<a className="outline-button" href={item.sourceURL} target="_blank" rel="noreferrer">Quelle <ArrowUpRight size={16} aria-hidden="true"/></a>}
 </div><div className="opening-entry-details"><div className="card-top"><span className="tag tag-green">{item.category}</span><button className={'icon-button '+(favorites.includes(item.id)?'selected':'')} onClick={()=>toggle(item.id)} aria-label={favorites.includes(item.id)?'Standort nicht mehr merken':'Standort merken'}><Bookmark size={20} fill={favorites.includes(item.id)?'currentColor':'none'}/></button></div>{published&&<div className={'opening-today '+(item.hoursKind!=='practice'&&state.label==='Laut Wochenplan jetzt geöffnet'?'open':'')}><strong><Clock size={17}/>{item.hoursKind==='practice'?'Reguläre Sprechzeiten':state.label}</strong><span>{item.openLibraryWeek?'Heute mit Personal':'Heute'}</span><b data-no-translate={state.ranges?.length?true:undefined}>{ranges(state.ranges)}</b>{state.note&&<span className="opening-restriction">{state.note}</span>}</div>}
 {library&&<div className="opening-library"><strong>Open Library · ohne Personal</strong><p>{library.label}</p><b data-no-translate={library.ranges?.length?true:undefined}>{ranges(library.ranges)}</b><p>Nur mit freigeschaltetem Open-Library-Ausweis für Erwachsene.</p></div>}
 {state.next&&<p className="opening-next"><span>Nächste reguläre Zeit</span><strong data-no-translate>{date(state.next.date)} · {ranges([[state.next.from,state.next.to]])}</strong>{state.next.note&&<span className="opening-restriction">{state.next.note}</span>}</p>}
 {deviations.length>0&&<div className="opening-deviations"><strong className="opening-deviations-title">Feiertage & Sonderzeiten</strong>{library&&<h3>Service mit Personal</h3>}{deviations.map((r:any)=><p className={'opening-special'+(r.unconfirmed?' unconfirmed':'')} key={r.date}><strong><time dateTime={r.date} data-no-translate>{day(r.date)}{r.to!==r.date?' – '+day(r.to):''}</time>{r.name&&<><span aria-hidden="true"> · </span><span>{r.name}</span></>}</strong><span data-no-translate={r.ranges?.length?true:undefined}>{ranges(r.ranges)}</span>{r.note&&<span className="opening-restriction">{r.note}</span>}</p>)}{deviations.some((r:any)=>r.unconfirmed)&&<p className="small muted">Für Tage ohne Angabe des Anbieters zeigen wir keine Zeiten. Bitte vorher nachfragen.</p>}</div>}
 {library&&<h3>Open Library · ohne Personal</h3>}{(item.openLibrarySpecialHours||[]).filter((s:any)=>s.date>=state.date).slice(0,3).map((s:any)=><p className="opening-special" key={'library-'+s.date}><strong>Open Library · Sonderzeit</strong><span><time data-no-translate>{date(s.date)}</time> · <span data-no-translate>{ranges(s.ranges)}</span></span></p>)}
 {published&&<details><summary>Wochenplan ansehen</summary><div className="opening-week">{DAYS.map((d:string,i:number)=><div key={d}><strong>{d}</strong><span data-no-translate={item.week?.[i]?.length?true:undefined}>{ranges(item.week?.[i])}</span></div>)}</div>{item.openLibraryWeek&&<><h3>Open Library · ohne Personal</h3><div className="opening-week">{DAYS.map((d:string,i:number)=><div key={d}><strong>{d}</strong><span data-no-translate={item.openLibraryWeek[i]?.length?true:undefined}>{ranges(item.openLibraryWeek[i])}</span></div>)}</div></>}</details>}
 {item.contact&&<div className="directory-contact"><strong>{item.contact.label||'Kontakt'}</strong><div className="opening-links">
 {item.callHref&&<span className="small"><span>Telefon</span> <span data-no-translate>{item.contact.phone}</span></span>}
 {!item.callHref&&item.contact.phone&&<span className="small">{t('Telefonnummer nicht bestätigt. Bitte prüfe die verlinkte Quelle.')}</span>}
 {safeDirectoryURL(item.contact.formURL)&&<a className="text-button" href={item.contact.formURL} target="_blank" rel="noreferrer">Kontaktformular <ArrowUpRight size={16}/></a>}</div>
 {item.contact.email&&<MailChoices email={item.contact.email} name={item.title}/>}
 {safeDirectoryURL(item.contact.sourceURL)&&item.contact.sourceURL!==item.sourceURL&&<a className="small" href={item.contact.sourceURL} target="_blank" rel="noreferrer">{item.contact.sourceLabel||'Kontaktquelle'} <ArrowUpRight size={12}/></a>}</div>}
 {item.category==='Restaurants'&&<RestaurantExtras item={item}/>}
 <div className="opening-notes">{(item.notes||[]).map((s:string)=><p key={s}>{s}</p>)}</div><div className="opening-links">{item.websiteURL&&item.sourceURL!==item.websiteURL&&<a className="text-button" href={item.sourceURL} target="_blank" rel="noreferrer">{item.sourceLabel||t('Originalquelle')} <ArrowUpRight size={16} aria-hidden="true"/></a>}</div>{item.sourceIssue&&<p className="source-note warn"><Info size={14}/><span>{item.sourceIssue.status==='gone'?'Die Quellenseite des Anbieters ist nicht mehr auffindbar. Bitte vor einem Besuch beim Anbieter nachfragen.':'Die Quellenseite des Anbieters war zuletzt mehrere Tage nicht erreichbar. Bitte vor einem Besuch beim Anbieter nachfragen.'} <span>Ausfall seit:</span> <time data-no-translate>{date(item.sourceIssue.since)}</time></span></p>}<p className={'source-note '+(state.stale||item.status==='error'||item.status==='changed'?'warn':'')}><Info size={14}/><span>{item.status==='error'?'Letzter Abruf fehlgeschlagen. Bestätigter Stand:':item.status==='changed'?'Seite des Anbieters seit der Prüfung geändert. Bestätigter Stand:':'Inhalt geprüft:'} <time data-no-translate>{item.checkedAt?date(item.checkedAt):'—'}</time></span></p>{(item.extraSources||[]).map((s:any)=><div className="opening-extra-note" key={s.sourceURL||s.url}><div>{(s.notes||[]).map((note:string)=><p key={note}>{note}</p>)}</div><p className="small muted">{s.status==='error'?'Zusatzhinweis nicht aktuell bestätigt. Letzter Stand:':'Zusatzhinweis geprüft:'} <time data-no-translate>{s.checkedAt?date(s.checkedAt):'—'}</time></p><a className="opening-extra" key={s.sourceURL||s.url} href={s.sourceURL||s.url} target="_blank" rel="noreferrer">{s.title||(s.kind==='specialHours'?'Saisonale Sonderzeiten':s.kind==='openLibrarySpecialHours'?'Sonderzeiten der Open Library':'Aktuelle Zufahrt')}<ArrowUpRight size={14}/></a></div>)}</div></details>
 {item.callHref&&<div className="directory-quick-actions"><a className="text-button" href={item.callHref} aria-label={t('Anrufen')+': '+item.title+' · '+item.contact.phone}><Phone size={16} aria-hidden="true"/>{t('Anrufen')}</a></div>}
 </article>})}</div>{items.length>limit&&<button className="outline-button directory-load-more" onClick={()=>changeView({limit:limit+12})}>Weitere Orte anzeigen</button>}{!items.length&&<p className="empty-state">Keine Standorte für diese Auswahl. Wähle eine andere Kategorie oder suche nach einem Namen.</p>}<details className="opening-card"><summary>Offizielle Verzeichnisse und Notdienst</summary><div className="opening-entry-details"><p>Kein amtliches Gesamtverzeichnis. Kurzfristige Änderungen und Termine bitte direkt beim Anbieter prüfen.</p><div className="filter-row">{[
 ['Arztpraxen in Verl','https://www.verl.de/wohnen-leben/gesundheit/aerztinnen-und-aerzte-in-verl.html'],
 ['Praxisfinder der 116117','https://arztsuche.116117.de/'],
 ['Apotheken in Verl','https://www.verl.de/wohnen-leben/gesundheit/apotheken-in-verl.html'],
 ['Apotheken-Notdienst','https://www.aponet.de/notdienstsuche/33415-Verl'],
 ['Anwaltssuche (amtliches Verzeichnis)','https://www.rechtsanwaltsregister.org/'],
 ['Notarsuche (Bundesnotarkammer)','https://www.notar.de/notarsuche/notarsuche'],
 ['Post- und Paketstationen','https://www.dhl.de/de/privatkunden/dhl-standorte-finden.html'],
 ['Verler Branchenverzeichnis','https://www.verl.de/wirtschaft-arbeit/branchenverzeichnis.html']
 ].map(([label,url])=><a key={url} className="outline-button" href={url} target="_blank" rel="noreferrer">{label}<ArrowUpRight size={16}/></a>)}</div></div></details><p className="small muted">Deine gemerkten Orte werden nur auf diesem Gerät gespeichert.</p></section>;
}

