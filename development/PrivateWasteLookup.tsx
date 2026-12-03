import {useState} from 'react';
import {CalendarDays,Trash2} from 'lucide-react';
import {CalendarFileButton,EventCalendarActions} from './EventTools';
import LocalWasteCalendar from './LocalWasteCalendar';
import {appLocale} from './language.mjs';
import {LOCAL_PRIVATE_WASTE,PACK_FORMAT,MAX_PRIVATE_WASTE_SIZE,normalizeStreet,parsePrivateWaste,futureWaste} from './private-waste.mjs';

const read=()=>{try{const x=JSON.parse(localStorage.getItem(LOCAL_PRIVATE_WASTE)||'null');return x&&typeof x.text==='string'?{...x,data:parsePrivateWaste(x.text)}:null}catch{return null}};
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const fmt=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString(appLocale(),{weekday:'short',day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Berlin'});
const bin=(type:string)=>({'Restmüll':'#566063','Biotonne':'#41834b','Papiertonne':'#316597','Gelbe Tonne':'#b77a04'}[type]||'#566063');
export default function PrivateWasteLookup({wasteURL,streetsURL}:{wasteURL:string,streetsURL:string}){
 const [saved]=useState(read),[packet,setPacket]=useState(saved?.data||null),[raw,setRaw]=useState<string>(saved?.text||''),[streetId,setStreetId]=useState<string>(saved?.streetId||''),[search,setSearch]=useState(''),[rhythm,setRhythm]=useState(saved?.rhythm||'2'),[remember,setRemember]=useState(Boolean(saved)),[shown,setShown]=useState(false),[message,setMessage]=useState('');
 const street=packet?.streets.find((x:any)=>x.id===Number(streetId));
 const terms=normalizeStreet(search.trim());
 const streets=packet?.streets.filter((x:any)=>x.id===Number(streetId)||normalizeStreet(x.name).includes(terms))||[];
 const rows=futureWaste(packet,streetId,rhythm,today());
 const entries=rows.map((r:any)=>({id:'mull-'+r.type+'-'+r.date,title:r.type+' rausstellen',date:r.date,location:'Verl',sourceURL:wasteURL}));
 function persist(wanted:boolean,file=raw,id=streetId,r=rhythm){
  try{if(wanted&&file)localStorage.setItem(LOCAL_PRIVATE_WASTE,JSON.stringify({text:file,streetId:id,rhythm:r}));else localStorage.removeItem(LOCAL_PRIVATE_WASTE)}
  catch{setRemember(false);setMessage('Die Datei ist geöffnet, konnte aber auf diesem Gerät nicht dauerhaft gespeichert werden.')}
 }
 async function load(file?:File){
  if(!file)return;setMessage('');
  if(file.size>MAX_PRIVATE_WASTE_SIZE){setMessage('Die Datei ist zu groß. Wähle die private Einrichtungsdatei aus dem Chat.');return;}
  try{
   const data=parsePrivateWaste(await file.text()),text=JSON.stringify({format:PACK_FORMAT,data}),prior=packet?.streets.find((x:any)=>x.id===Number(streetId)), retained=prior?data.streets.find(x=>x.name===prior.name&&x.district===prior.district):undefined;
   const id=retained?String(retained.id):'';
   setPacket(data);setRaw(text);setStreetId(id);setSearch('');setShown(false);
   setMessage('Datei eingerichtet. Jetzt kannst du deine Straße im Dropdown auswählen.');
   persist(remember,text,id);
  }catch(e:any){setMessage(e?.message||'Datei konnte nicht geöffnet werden.')}
 }
 function forget(){
  persist(false);setRemember(false);setPacket(null);setRaw('');setStreetId('');setSearch('');setShown(false);setMessage('Private Abfuhrdaten wurden auf diesem Gerät aus der App entfernt.');
 }
 return <section className="own-waste-calendar private-waste-calendar">
  {!packet?<div className="settings-panel waste-calendar-setup">
   <h2>Straße direkt auswählen</h2>
   <p>Öffne einmal die private Einrichtungsdatei. Danach zeigt das Dropdown direkt den passenden Bezirk und die Tonnen. Die App lädt die vollständige Liste nicht aus dem Internet. Die Datei wird nur auf diesem Gerät gelesen.</p>
   <label>Private Einrichtungsdatei öffnen<input type="file" accept=".json,application/json" onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';void load(f)}}/></label>
   <label className="waste-remember"><input type="checkbox" checked={remember} onChange={e=>{setRemember(e.target.checked);persist(e.target.checked)}}/> Private Abfuhrdaten und Straßenauswahl auf diesem Gerät merken</label>
  </div>:<>
   <div className="settings-panel waste-calendar-setup">
    <h2>Deine Straße</h2>
    <div className="waste-calendar-fields"><label>Straße suchen<input type="search" value={search} onChange={e=>setSearch(e.target.value)} autoComplete="off" placeholder="z. B. Bahnhofstraße"/></label><label>Straße auswählen<select value={streetId} onChange={e=>{setStreetId(e.target.value);setShown(false);setMessage('');persist(remember,raw,e.target.value)}}><option value="">{streets.length?'Straße auswählen':'Keine passende Straße'}</option>{streets.map((x:any)=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label>Graue Tonne<select value={rhythm} onChange={e=>{setRhythm(e.target.value);persist(remember,raw,streetId,e.target.value)}}><option value="2">Alle 2 Wochen</option><option value="4">Alle 4 Wochen</option></select></label></div>
    <label className="waste-remember"><input type="checkbox" checked={remember} onChange={e=>{setRemember(e.target.checked);persist(e.target.checked)}}/> Private Abfuhrdaten und Straßenauswahl auf diesem Gerät merken</label>
    {street&&<p role="status"><strong>{street.name} · Abfuhrbezirk {street.district}</strong></p>}
   </div>
   {street&&<><div className="section-heading"><h2>Nächste Abholungen</h2></div>
    {rows.length>0?<><div className="event-tools-actions"><CalendarFileButton events={entries} fileName="Verl-Abfuhrtermine.ics" label="Alle kommenden Abholungen in Kalender übernehmen"/></div>
    <div className="waste-list">{rows.slice(0,shown?rows.length:8).map((r:any,i:number)=><article className="waste-local-row" key={r.date+'|'+r.type}><div><Trash2 size={26} color={bin(r.type)}/><div><strong>{r.type}{r.extra?' · Zusatzleerung':''}</strong><br/><time dateTime={r.date}>{fmt(r.date)}</time></div></div><EventCalendarActions event={entries[i]}/></article>)}</div>
    {rows.length>8&&<button type="button" className="outline-button" onClick={()=>setShown(!shown)}>{shown?'Weniger Termine':'Alle '+rows.length+' Abholungen anzeigen'}</button>}</>:<div className="notice"><CalendarDays size={20}/>In dieser Datei sind keine kommenden Termine für den Bezirk enthalten.</div>}</>}
   <p className="small muted">Quelle: Stadt Verl. Daten aus dieser Datei bis {fmt(packet.through)}. Änderungen der Stadt werden nicht automatisch übernommen.</p>
   <div className="event-tools-actions"><label>Neue Einrichtungsdatei öffnen<input type="file" accept=".json,application/json" onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';void load(f)}}/></label><button type="button" className="text-button" onClick={forget}>Private Abfuhrdaten löschen</button></div>
  </>}
  {message&&<p role="status" className="notice">{message}</p>}
  <details className="event-card-tools"><summary>Offiziellen Abfallkalender und Dateiimport öffnen</summary><LocalWasteCalendar wasteURL={wasteURL} streetsURL={streetsURL}/></details>
 </section>;
}
