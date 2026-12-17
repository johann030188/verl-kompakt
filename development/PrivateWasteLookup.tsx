import {useEffect,useRef,useState} from 'react';
import {CalendarDays,ChevronDown,Trash2} from 'lucide-react';
import {CalendarPicker,EventCalendarActions} from './EventTools';
import LocalWasteCalendar from './LocalWasteCalendar';
import {appLocale} from './language.mjs';
import {PACK_FORMAT,MAX_PRIVATE_WASTE_SIZE,normalizeStreet,parsePrivateWaste,futureWaste,readFastPrivateWaste,restorePrivateWaste,savePrivateWasteOnDevice,deletePrivateWasteOnDevice} from './private-waste.mjs';

const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const fmt=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString(appLocale(),{weekday:'short',day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Berlin'});
const bin=(type:string)=>({'Restmüll':'#566063','Biotonne':'#41834b','Papiertonne':'#316597','Gelbe Tonne':'#b77a04'}[type]||'#566063');
type Profile={data:any,text:string,streetId:string,rhythm:string};
export default function PrivateWasteLookup({wasteURL,streetsURL}:{wasteURL:string,streetsURL:string}){
 const [profile,setProfile]=useState<Profile|null>(readFastPrivateWaste),active=useRef(true);
 const [restoring,setRestoring]=useState(!profile),[busy,setBusy]=useState(false),[search,setSearch]=useState(''),[shown,setShown]=useState(false),[message,setMessage]=useState('');
 const picker=useRef<HTMLInputElement>(null),revision=useRef(0);
 useEffect(()=>{active.current=true;const rev=revision.current;
  restorePrivateWaste().then(p=>{if(active.current&&rev===revision.current){if(p)setProfile(p);setRestoring(false);}});
  return()=>{active.current=false};
 },[]);
 const street=profile?.data.streets.find((x:any)=>x.id===Number(profile.streetId));
 const terms=normalizeStreet(search.trim());
 const streets=profile?.data.streets.filter((x:any)=>x.id===Number(profile.streetId)||normalizeStreet(x.name).includes(terms))||[];
 const rows=futureWaste(profile?.data,profile?.streetId,profile?.rhythm,today());
 const entries=rows.map((r:any)=>({id:'mull-'+r.type+'-'+r.date,title:r.type+' rausstellen',date:r.date,location:'Verl',sourceURL:wasteURL}));
 const next=rows[0]?.date;
 const firstBins=next?rows.filter(r=>r.date===next):[];
 async function persist(p:Profile,ok=''){
  const n=++revision.current;setProfile(p);setRestoring(false);
  const local=await savePrivateWasteOnDevice(p);
  if(!active.current||n!==revision.current)return;
  setMessage(local?ok:'Der Aufruf hat geklappt, aber dieser Browser konnte die Auswahl nicht dauerhaft speichern.');
 }
 async function load(file?:File){
  if(!file||busy)return;
  setBusy(true);setMessage('');
  try{
   if(file.size>MAX_PRIVATE_WASTE_SIZE)throw Error('Die Datei ist zu groß. Wähle die private Einrichtungsdatei aus dem Chat.');
   const data=parsePrivateWaste(await file.text()),text=JSON.stringify({format:PACK_FORMAT,data});
   const prior=profile?.data.streets.find((x:any)=>x.id===Number(profile.streetId));
   const retained=prior?data.streets.find(x=>x.name===prior.name&&x.district===prior.district):undefined;
   setSearch('');setShown(false);
   await persist({data,text,streetId:retained?String(retained.id):'',rhythm:profile?.rhythm||'2'},'Auf diesem Gerät gespeichert. Du kannst jetzt deine Straße auswählen.');
  }catch(e:any){if(active.current)setMessage(e?.message||'Datei konnte nicht geöffnet werden.')}
  finally{if(active.current)setBusy(false)}
 }
 async function forget(){
  const rev=++revision.current;setBusy(true);
  const result=await deletePrivateWasteOnDevice();
  if(!active.current||rev!==revision.current)return;
  setBusy(false);if(!result.quick||!result.backup){setMessage('Nicht alle Gerätespeicher konnten bestätigt werden. Lösche bei Bedarf die Websitedaten im Browser.');return;}
  setProfile(null);setSearch('');setShown(false);setMessage('Private Abfuhrdaten wurden auf diesem Gerät aus der App entfernt.');
 }
 return <section className="own-waste-calendar private-waste-calendar">
  <input hidden ref={picker} type="file" accept=".json,application/json" aria-label="Private Einrichtungsdatei auswählen" onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';void load(f)}}/>
  {restoring?<p role="status">Gespeicherten Kalender prüfen …</p>:!profile?<div className="settings-panel waste-calendar-setup">
   <h2>Straßenauswahl einmalig einrichten</h2>
   <p>Wähle die private Einrichtungsdatei aus dem Chat. Damit speicherst du den Abfallkalender in dieser App auf diesem Gerät. Die Liste wird nicht hochgeladen.</p>
   <button type="button" className="primary-button" disabled={busy} onClick={()=>picker.current?.click()}>{busy?'Wird gespeichert …':'Einrichtungsdatei auf diesem Gerät speichern'}</button>
  </div>:<>
   <div className="settings-panel waste-street-picker">
    <label htmlFor="private-waste-street">Deine Straße</label>
    <div className="waste-select-wrap"><select id="private-waste-street" aria-label="Straße auswählen" value={profile.streetId} onChange={e=>{setShown(false);void persist({...profile,streetId:e.target.value});}}><option value="">{streets.length?'Straße auswählen':'Keine passende Straße'}</option>{streets.map((x:any)=><option key={x.id} value={x.id}>{x.name}</option>)}</select><ChevronDown size={25} aria-hidden="true"/></div>
    {street&&<p className="waste-district" role="status">Abfuhrbezirk <strong>{street.district}</strong></p>}
    <details className="waste-options"><summary>Suchfeld und Tonnenrhythmus</summary>
     <div className="waste-calendar-fields"><label>Straße suchen<input type="search" value={search} onChange={e=>setSearch(e.target.value)} autoComplete="off" placeholder="z. B. Bahnhofstraße"/></label><label>Graue Tonne<select value={profile.rhythm} onChange={e=>void persist({...profile,rhythm:e.target.value})}><option value="2">Alle 2 Wochen</option><option value="4">Alle 4 Wochen</option></select></label></div>
    </details>
   </div>
   {street&&<>{next?<div className="settings-panel waste-next"><div><span className="eyebrow">Als Nächstes rausstellen</span><h2>{fmt(next)}</h2></div><div className="waste-next-bins">{firstBins.map(r=><span key={r.type}><Trash2 style={{color:bin(r.type)}} size={28}/><strong>{r.type}{r.extra?' · Zusatzleerung':''}</strong></span>)}</div><CalendarPicker events={entries.filter(e=>e.date===next)} fileName="Verl-Naechste-Abholung.ics" title="Nächste Abholung" /></div>:<div className="notice"><CalendarDays size={20}/>In dieser Datei sind keine kommenden Termine für den Bezirk enthalten.</div>}
    {rows.length>0&&<details className="event-card-tools"><summary>Alle Abholtermine anzeigen</summary>
    <CalendarPicker events={entries} fileName="Verl-Abfuhrtermine.ics" label="Alle Abholtermine in den Kalender" title="Abholtermine"/>
    <div className="waste-list">{rows.slice(0,shown?rows.length:8).map((r:any,i:number)=><article className="waste-local-row" key={r.date+'|'+r.type}><div><Trash2 size={26} color={bin(r.type)}/><div><strong>{r.type}{r.extra?' · Zusatzleerung':''}</strong><br/><time dateTime={r.date}>{fmt(r.date)}</time></div></div><EventCalendarActions event={entries[i]}/></article>)}</div>
    {rows.length>8&&<button type="button" className="outline-button" onClick={()=>setShown(!shown)}>{shown?'Weniger Termine':'Alle '+rows.length+' Abholungen anzeigen'}</button>}</details>}</>}
   <details className="event-card-tools"><summary>Kalenderdatei verwalten</summary><p className="small muted">Quelle: Stadt Verl. Daten aus dieser Datei bis {fmt(profile.data.through)}. Änderungen der Stadt werden nicht automatisch übernommen.</p>
   <div className="event-tools-actions"><button type="button" className="outline-button" disabled={busy} onClick={()=>picker.current?.click()}>Neue Datei auf diesem Gerät speichern</button><button type="button" className="text-button" disabled={busy} onClick={()=>void forget()}>Private Abfuhrdaten löschen</button></div></details>
  </>}
  {message&&<p role="status" className="notice">{message}</p>}
  <details className="event-card-tools"><summary>Offiziellen Abfallkalender und Dateiimport öffnen</summary><LocalWasteCalendar wasteURL={wasteURL} streetsURL={streetsURL}/></details>
 </section>;
}
