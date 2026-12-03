import {useState} from 'react';
import {ArrowUpRight,CalendarDays,Info,Trash2} from 'lucide-react';
import {EventCalendarActions,CalendarFileButton} from './EventTools';
import {readWasteCalendar} from './waste-local.mjs';
import {appLocale} from './language.mjs';

const KEY='verl-own-waste-calendar-v1', LIMIT=800000;
const valid=(x:any)=>x&&typeof x.street==='string'&&[1,2,3,4,5].includes(x.district)&&Array.isArray(x.rows)&&x.rows.every((r:any)=>typeof r.date==='string'&&typeof r.type==='string');
const read=()=>{try{const x=JSON.parse(localStorage.getItem(KEY)||'null');return (Array.isArray(x)?x.filter(valid):valid(x)?[x]:[]).slice(0,8)}catch{return []}};
const profileKey=(x:any)=>x.street.toLocaleLowerCase('de')+' · '+x.district;
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const fmt=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString(appLocale(),{weekday:'short',day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Berlin'});
const bin=(type:string)=>({'Restmüll':'#566063','Biotonne':'#41834b','Papiertonne':'#316597','Gelbe Tonne':'#b77a04'}[type]||'#566063');
export default function LocalWasteCalendar({wasteURL,streetsURL}:{wasteURL:string,streetsURL:string}){
 const [profiles,setProfiles]=useState<any[]>(read),[selected,setSelected]=useState(''),saved=profiles.find(x=>profileKey(x)===selected)||profiles[0];
 const [street,setStreet]=useState(saved?.street||''),[district,setDistrict]=useState(String(saved?.district||'')),[remember,setRemember]=useState(Boolean(saved)),[rhythm,setRhythm]=useState(saved?.rhythm||'2'),[error,setError]=useState(''),[showAll,setShowAll]=useState(false),[setup,setSetup]=useState(!saved);
 function switchProfile(id:string){const x=profiles.find(y=>profileKey(y)===id);if(!x)return;setSelected(id);setStreet(x.street);setDistrict(String(x.district));setRhythm(x.rhythm);setShowAll(false);}
 const rows=(saved?.rows||[]).filter((r:any)=>r.date>=today()&&((saved?.rhythm||'2')!=='4'||!r.extra));
 const calendarEvents=rows.map((r:any)=>({id:'waste-'+r.type+'-'+r.date,title:r.type+' rausstellen',date:r.date,location:'Verl',sourceURL:wasteURL}));
 async function load(file?:File){
  if(!file)return;
  setError('');
  if(!street.trim()||!district){setError('Bitte zuerst Straße und Bezirk eintragen.');return;}
  if(file.size>LIMIT){setError('Diese Kalenderdatei ist zu groß. Bitte lade nur deinen Abfuhrbezirk.');return;}
  try{
   const next={street:street.trim().slice(0,100),district:Number(district),rhythm,rows:readWasteCalendar(await file.text(),district)};
   const key=profileKey(next),nextProfiles=[next,...profiles.filter(x=>profileKey(x)!==key)].slice(0,8);
   setProfiles(nextProfiles);setSelected(key);setSetup(false);setShowAll(false);
   try{if(remember)localStorage.setItem(KEY,JSON.stringify(nextProfiles));else localStorage.removeItem(KEY)}catch{setError('Der Kalender ist geöffnet, konnte aber nicht dauerhaft gespeichert werden.');}
  }catch(e:any){setError(e.message||'Die Kalenderdatei konnte nicht gelesen werden.')}
 }
 function clear(){try{localStorage.removeItem(KEY)}catch{}setProfiles([]);setSelected('');setStreet('');setDistrict('');setRhythm('2');setRemember(false);setSetup(true)}
 return <section className="own-waste-calendar">
  {saved&&<div className="section-heading"><div><span className="eyebrow">Persönlicher Abfallkalender</span><h2>Deine nächsten Abholungen</h2></div><button type="button" className="outline-button" onClick={()=>setSetup(!setup)}>{setup?'Einstellungen schließen':'Straße oder Datei hinzufügen'}</button></div>}
  {saved&&<div className="provider-note"><Info size={20}/><label>Meine Straße <select value={profileKey(saved)} onChange={e=>switchProfile(e.target.value)}>{profiles.map(x=><option key={profileKey(x)} value={profileKey(x)}>{x.street} · Bezirk {x.district}</option>)}</select></label></div>}
  {setup&&<div className="settings-panel waste-calendar-setup">
   <h2>Abfuhrtermine für deine Straße anzeigen</h2>
   <p>Schau den Bezirk bei der Stadt nach und lade dort die Kalenderdatei (.ics) für die gewünschten Tonnen herunter. Öffne diese Datei anschließend hier. Die App liest sie nur auf deinem Gerät.</p>
   <div className="event-tools-actions"><a className="outline-button" href={streetsURL} target="_blank" rel="noreferrer">Bezirk für meine Straße nachschlagen <ArrowUpRight size={17}/></a><a className="outline-button" href={wasteURL} target="_blank" rel="noreferrer">Offiziellen Abfallkalender holen <ArrowUpRight size={17}/></a></div>
   <div className="waste-calendar-fields"><label>Meine Straße<input value={street} maxLength={100} onChange={e=>setStreet(e.target.value)} autoComplete="off" placeholder="Straßenname (ohne Hausnummer)"/></label><label>Abfuhrbezirk<select value={district} onChange={e=>setDistrict(e.target.value)}><option value="">Bezirk auswählen</option>{[1,2,3,4,5].map(x=><option key={x} value={x}>{x}</option>)}</select></label><label>Graue Tonne<select value={rhythm} onChange={e=>setRhythm(e.target.value)}><option value="2">Alle 2 Wochen</option><option value="4">Alle 4 Wochen</option></select></label></div>
   <label className="waste-remember"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/> Straße und Kalender auf diesem Gerät merken</label>
   <label>Offizielle Kalenderdatei (.ics) öffnen<input type="file" accept=".ics,text/calendar" onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';void load(f)}}/></label>
  </div>}
  {error&&<p role="status" className="notice">{error}</p>}
  {saved&&(rows.length>0?<><div className="provider-note"><CalendarDays size={20}/><p>Die Termine stammen aus deiner Datei und aktualisieren sich nicht automatisch. Bei Änderungen bitte die neue Datei der Stadt öffnen.</p></div>
   <div className="event-tools-actions"><CalendarFileButton events={calendarEvents} fileName="Verl-Abfuhrtermine.ics" label="Alle kommenden Abholungen in Kalender übernehmen"/><button className="text-button" type="button" onClick={clear}>Meine Abfuhrdaten löschen</button></div>
   <div className="waste-list">{rows.slice(0,showAll?rows.length:8).map((r:any,i:number)=><article className="waste-local-row" key={r.date+'|'+r.type}><div><Trash2 size={26} color={bin(r.type)}/><div><strong>{r.type}</strong><br/><time dateTime={r.date}>{fmt(r.date)}</time></div></div><EventCalendarActions event={calendarEvents[i]}/></article>)}</div>
   {rows.length>8&&<button type="button" className="outline-button" onClick={()=>setShowAll(!showAll)}>{showAll?'Weniger Termine':'Alle '+rows.length+' Abholungen anzeigen'}</button>}</>:<div className="notice"><Info size={20}/>In dieser Datei sind keine kommenden Abholungen mehr. Lade den aktuellen Kalender der Stadt.</div>)}
  <p className="small muted">Für Google Kalender auf Android kann ein Sammelimport am Computer nötig sein. Wenn ein Kalender die Erinnerungen nicht übernimmt, prüfe sie nach dem Import.</p>
 </section>;
}
