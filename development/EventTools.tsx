import {excludedService} from './city-search.mjs';
import React,{useEffect,useId,useRef,useState} from 'react';
import {Bookmark,CalendarPlus,Info,ArrowUpRight,X} from 'lucide-react';
import {appLocale,countText} from './language.mjs';
import {canonicalEvent,eventKey,eventPriceFor,calculateEventTotal,eventICS,defaultReminder,eventAlarmInstant,googleEventURL,upcomingCalendarDates} from './event-tools.mjs';
const GROUP_KEY='verl-event-group-v1';
const money=(v:number)=>new Intl.NumberFormat(appLocale(),{style:'currency',currency:'EUR'}).format(v);
const readGroup=()=>{try{const p=JSON.parse(localStorage.getItem(GROUP_KEY)||'{}');return {adults:Number.isInteger(p.adults)&&p.adults>=0&&p.adults<=10?p.adults:2,children:Number.isInteger(p.children)&&p.children>=0&&p.children<=10?p.children:2,ages:Array.isArray(p.ages)?p.ages.filter((n:any)=>Number.isInteger(n)&&n>=0&&n<=17).slice(0,10):[7,10]};}catch{return {adults:2,children:2,ages:[7,10]}}};
const calendarTime=(date:Date)=>date.toLocaleString(appLocale(),{timeZone:'Europe/Berlin',weekday:'short',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
export function CalendarPicker({events,fileName='Verl-Veranstaltung.ics',label='In Kalender eintragen',title='',single=false}:any){
 const dialog=useRef<HTMLDialogElement>(null),titleId=useId();
 const [open,setOpen]=useState(false),[selected,setSelected]=useState(''),[mode,setMode]=useState('days'),[days,setDays]=useState('1'),[time,setTime]=useState(defaultReminder.time),[status,setStatus]=useState('');
 const now=new Date(),canonical=events.map(canonicalEvent),dates=single?upcomingCalendarDates(canonical[0],now):[];
 const dateKey=(d:any)=>d.date+'|'+(d.time||'');
 const date=dates.find(d=>dateKey(d)===selected)||dates[0];
 const exportEvents=single?(date?[{...canonical[0],dates:[date]}]:[]):canonical;
 const allDates=exportEvents.flatMap((e:any)=>upcomingCalendarDates(e,now));
 const timed=allDates.length>0&&allDates.every((d:any)=>d.time);
 const tooLateForDefault=single&&date&&timed&&!eventAlarmInstant(date,defaultReminder,now);
 const actualMode=mode!=='days'&&mode!=='none'&&!timed?'days':mode;
 const choice={mode:actualMode==='days'||actualMode==='none'?actualMode:'minutes',days:Number(days),time,minutes:Number(actualMode)};
 const invalid=actualMode==='days'&&(!Number.isInteger(choice.days)||choice.days<1||choice.days>30||!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(time));
 const alarms=open?allDates.map((d:any)=>eventAlarmInstant(d,choice,now)).filter(Boolean):[];
 const lost=actualMode!=='none'&&!invalid&&alarms.length<allDates.length;
 const google=single&&date?googleEventURL(exportEvents[0],now):'';
 const android=typeof navigator!=='undefined'&&/Android/i.test(navigator.userAgent);
 const mainTitle=single?canonical[0]?.title:title||label;
 const batchCount=!single&&allDates.length>1?allDates.length:0;
 const sameDay=!single&&allDates.length>0&&allDates.every((d:any)=>d.date===allDates[0].date);
 const alarmTime=alarms.length>0&&alarms.every(a=>+a===+alarms[0])?alarms[0]:null;
 function show(){
  setMode(tooLateForDefault?'30':'days');setDays('1');setTime(defaultReminder.time);setStatus('');
  dialog.current?.showModal();setOpen(true);
 }
 function download(){
  const stamp=new Date(),pending=exportEvents.flatMap((e:any)=>upcomingCalendarDates(e,stamp));
  if(!pending.length){setStatus('Dieser Termin ist bereits vorbei.');return;}
  if(actualMode!=='none'&&!pending.some((d:any)=>eventAlarmInstant(d,choice,stamp))){setStatus('Wähle eine Uhrzeit, die noch nicht vorbei ist, oder „Ohne Erinnerung“.');return;}
  const url=URL.createObjectURL(new Blob([eventICS(exportEvents,stamp,choice)],{type:'text/calendar'})),a=document.createElement('a');
  a.href=url;a.download=fileName;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  setStatus(android?'Datei geladen? Folge den Android-Schritten unten und prüfe den Hinweis im Kalender.':'Öffne die .ics-Datei und tippe im Kalender auf „Hinzufügen“ oder „Alle hinzufügen“. Prüfe dort die Erinnerung.');
 }
 if(!allDates.length&&!open)return null;
 return <div className="calendar-picker">
  <button type="button" className="primary-button calendar-trigger" onClick={show}><CalendarPlus size={19} aria-hidden="true"/>{label}</button>
  <dialog ref={dialog} className="calendar-dialog" aria-labelledby={titleId} onClose={()=>setOpen(false)}>{open&&<div className="calendar-dialog-body">
   <div className="calendar-dialog-head"><h2 id={titleId}>In Kalender eintragen</h2><button type="button" className="icon-button" aria-label="Schließen" onClick={()=>dialog.current?.close()}><X size={21}/></button></div>
   <strong className="calendar-title">{mainTitle}{batchCount>0&&<small> · <span data-no-translate>{countText(batchCount,'events')}</span></small>}</strong>
   {single&&date&&(dates.length>1?<label>Welcher Termin?<select value={dateKey(date)} onChange={ev=>{setSelected(ev.target.value);setStatus('')}}>{dates.map(d=><option key={dateKey(d)} value={dateKey(d)}>{new Date(d.date+'T12:00:00Z').toLocaleDateString(appLocale(),{timeZone:'Europe/Berlin'})}{d.time?' · '+d.time+' Uhr':''}</option>)}</select></label>:<time dateTime={date.date}>{new Date(date.date+'T12:00:00Z').toLocaleDateString(appLocale(),{weekday:'short',day:'numeric',month:'long',timeZone:'Europe/Berlin'})}{date.time?' · '+date.time+' Uhr':''}</time>)}
   {sameDay&&<time dateTime={allDates[0].date}>{new Date(allDates[0].date+'T12:00:00Z').toLocaleDateString(appLocale(),{weekday:'short',day:'numeric',month:'long',timeZone:'Europe/Berlin'})}</time>}
   <label>Wann möchtest du erinnert werden?<select value={actualMode} onChange={e=>{setMode(e.target.value);setStatus('')}}>
    <option value="days">An einem Tag vorher</option>{timed&&<><option value="30">30 Minuten vorher</option><option value="60">1 Stunde vorher</option><option value="120">2 Stunden vorher</option></>}<option value="none">Ohne Erinnerung</option>
   </select></label>
   {actualMode==='days'&&<div className="calendar-reminder-fields"><label>Tage vorher<input type="number" inputMode="numeric" min="1" max="30" step="1" value={days} onChange={e=>{setDays(e.target.value);setStatus('')}}/></label><label>Uhrzeit<input type="time" value={time} onChange={e=>{setTime(e.target.value);setStatus('')}}/></label></div>}
   {alarmTime&&<p className="calendar-preview" aria-live="polite"><span>Erinnerung:</span> <strong data-no-translate>{calendarTime(alarmTime)}</strong></p>}
   {invalid&&<p className="small" role="status">Bitte 1 bis 30 Tage und eine Uhrzeit wählen.</p>}
   {lost&&<p className="small" role="status">{!alarms.length?'Diese Erinnerungszeit ist nicht verfügbar oder bereits vorbei. Wähle eine andere Zeit oder „Ohne Erinnerung“.':'Bei einzelnen Terminen ist die gewählte Erinnerungszeit bereits vorbei. Diese werden ohne Erinnerung eingetragen.'}</p>}
   <button type="button" className="primary-button calendar-open" disabled={!allDates.length||invalid||lost&&!alarms.length} onClick={download}><CalendarPlus size={19} aria-hidden="true"/>{android?'Kalenderdatei laden':'Kalenderdatei öffnen oder laden'}</button>
   {!android&&<p className="small">Öffnet oder lädt eine Kalenderdatei (.ics). Bestätige das Hinzufügen in deinem Kalender.</p>}
   {status&&<p className="calendar-preview" role="status">{status}</p>}
   <details className="calendar-help" open={android||undefined}><summary>Android: So speicherst du Termine</summary>
    {google&&<><p className="small">Einzeltermin: Öffne den Termin in Google Kalender. Stelle dort die Benachrichtigung ein und tippe auf „Speichern“. Der Link übergibt die Termindaten an Google, aber nicht deine gewählte Erinnerung.</p><a href={google} className="outline-button" target="_blank" rel="noreferrer" data-calendar-link>In Google Kalender öffnen <ArrowUpRight size={16}/></a></>}
    <p className="small">Samsung: Öffne die geladene .ics-Datei unter „Eigene Dateien → Downloads“. Wenn dir eine Kalender-App angeboten wird, öffne sie damit und prüfe nach dem Speichern den Hinweis.</p>
    <p className="small">Für mehrere Termine oder wenn sich die Datei nicht öffnen lässt: Am Computer in Google Kalender auf „Einstellungen → Importieren & Exportieren“ gehen und die .ics-Datei importieren. Auf dem Handy dasselbe Google-Konto verwenden und die Benachrichtigungen im Kalender prüfen.</p>
    <a className="text-button" href="https://support.google.com/calendar/answer/37118?hl=de" target="_blank" rel="noreferrer">Google-Anleitung zum Import <ArrowUpRight size={16}/></a>
   </details>
  </div>}</dialog>
 </div>;
}
export function EventSaveButton({event,savedEvents=[],onToggleSaved,compact=false}:any){const canonical=canonicalEvent(event),key=eventKey(canonical),saved=Array.isArray(savedEvents)&&savedEvents.some((e:any)=>typeof e==='string'?e===key:eventKey(e)===key),label=saved?'In der App gemerkt':'In der App merken';
 // compact: icon button (44 px) for the start page; the label stays as text for screen readers.
 return <button type="button" className={'event-tools-save outline-button '+(compact?'event-tools-save-compact ':'')+(saved?'selected':'')} aria-pressed={saved} disabled={!canonical.dates.length||typeof onToggleSaved!=='function'} onClick={()=>onToggleSaved(canonical)}><Bookmark size={compact?20:17} aria-hidden="true" fill={saved?'currentColor':'none'}/>{compact?<span className="sr-only">{label}</span>:label}</button>}
export function EventPriceControl({event,prices}:any){const price=eventPriceFor(event,prices),[group,setGroup]=useState(readGroup),[variant,setVariant]=useState('');const variants=Array.isArray(price?.variants)?price.variants:Array.isArray(price?.regular?.variants)?price.regular.variants:[];const selected=variants.find((v:any)=>v.id===variant)||variants[0],effective=selected?{...price,...selected,regular:selected.regular||selected}:price;const result=calculateEventTotal(effective,group.adults,group.children,group.ages);useEffect(()=>{try{localStorage.setItem(GROUP_KEY,JSON.stringify(group))}catch{}},[group]);
 const setCount=(key:'adults'|'children',value:string)=>{const n=Math.min(10,Math.max(0,parseInt(value)||0));setGroup((g:any)=>({...g,[key]:n,ages:key==='children'?Array.from({length:n},(_,i)=>g.ages[i]??(i===0?7:i===1?10:0)):g.ages}));};
 return <div className="event-price-control"><div className="event-price-heading"><h4>Was kostet es für uns?</h4>{price?.free===true&&<span className="tag tag-green">Eintritt frei</span>}</div>{variants.length>0&&<label>Tarif auswählen<select value={selected?.id||''} onChange={e=>setVariant(e.target.value)}>{variants.map((v:any)=><option key={v.id} value={v.id}>{v.label||v.title||v.id}</option>)}</select></label>}<div className="event-price-people"><label>Erwachsene<input data-no-translate type="number" min="0" max="10" value={group.adults} onChange={e=>setCount('adults',e.target.value)}/></label><label>Kinder<input data-no-translate type="number" min="0" max="10" value={group.children} onChange={e=>setCount('children',e.target.value)}/></label></div>{group.children>0&&<fieldset className="event-price-ages"><legend>Kinderalter · Jahre</legend>{Array.from({length:group.children},(_,i)=><label key={i}><span>Kind <span data-no-translate>{i+1}</span></span><input data-no-translate aria-label={'Alter Kind '+(i+1)} type="number" min="0" max="17" value={group.ages[i]??''} onChange={e=>{const n=e.target.value===''?null:Math.min(17,Math.max(0,parseInt(e.target.value)||0));setGroup((g:any)=>({...g,ages:Array.from({length:g.children},(_,j)=>j===i?n:g.ages[j])}));}}/></label>)}</fieldset>}<div className={'event-price-result '+result.status} aria-live="polite"><strong>{result.status==='total'?'Bestätigter Gesamtpreis':result.status==='known-entry'?'Bekannte Eintrittssumme':'Gesamtpreis nicht bestätigt'}</strong>{result.entryEUR!==null&&<b data-no-translate>{money(result.status==='total'?result.totalEUR:result.entryEUR)}</b>}<p>{result.reason}</p>{result.usedFamilyTicket&&<p>Passende Familienkarte berücksichtigt.</p>}</div>{effective?.regular?.note&&!excludedService(effective.regular.note)&&<p className="event-price-note">{effective.regular.note}</p>}{price?.note&&!excludedService(price.note)&&<p className="event-price-note">{price.note}</p>}{price?.sourceURL&&!excludedService(price.sourceURL)&&<a className="text-button" href={price.sourceURL} target="_blank" rel="noreferrer">Offizielle Preise prüfen <ArrowUpRight size={15}/></a>}{price?.checkedAt&&<p className="source-note">Preise geprüft: <time data-no-translate>{new Date(price.checkedAt).toLocaleDateString(appLocale(),{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Europe/Berlin'})}</time></p>}<p className="event-price-privacy"><Info size={14}/>Personenzahl und Kinderalter bleiben in diesem Browser. Es werden keine Namen benötigt.</p></div>
}
export function EventCalendarActions({event}:any){
 return <CalendarPicker events={[event]} single/>;
}
export default function EventTools({event,prices,savedEvents=[],onToggleSaved}:any){const e=canonicalEvent(event);return <section className="event-tools"><div className="event-tools-actions"><EventSaveButton event={event} savedEvents={savedEvents} onToggleSaved={onToggleSaved}/></div><EventPriceControl event={e} prices={prices}/></section>}
