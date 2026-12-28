import {SourceCredit} from './SourceReference';
import {useEffect,useMemo,useRef,useState} from 'react';
import {CalendarDays,MapPin,Trash2} from 'lucide-react';
import {CalendarPicker,EventCalendarActions} from './EventTools';
import LocalWasteCalendar from './LocalWasteCalendar';
import {appLocale} from './language.mjs';
import {PACK_FORMAT,MAX_PRIVATE_WASTE_SIZE,parsePrivateWaste,readFastPrivateWaste,restorePrivateWaste,savePrivateWasteOnDevice,deletePrivateWasteOnDevice} from './private-waste.mjs';
import {buildStreetIndex,suggestStreets,houseFromQuery,resolveChoice,rangeText,upcomingWaste,yearCoverage,loadPublicWaste} from './waste-directory.mjs';

export type WasteChoice={street:string,house:string,rhythm:string};
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const fmt=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString(appLocale(),{weekday:'short',day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Berlin'});
const fmtDay=(value:string)=>new Date(value).toLocaleDateString(appLocale(),{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Berlin'});
const bin=(type:string)=>({'Restmüll':'#566063','Biotonne':'#41834b','Papiertonne':'#316597','Gelbe Tonne':'#b77a04'}[type]||'#566063');

// Loads the city's street directory and dates: the public file first, then a setup file kept on this device.
export function useWasteSource(url:string,active:boolean){
 const [pub,setPub]=useState<any>(null),[pack,setPack]=useState<any>(readFastPrivateWaste),[state,setState]=useState('idle'),started=useRef(false);
 useEffect(()=>{
  if(!active||started.current)return;started.current=true;setState('loading');
  Promise.all([loadPublicWaste(url).catch(()=>null),restorePrivateWaste().catch(()=>null)]).then(([p,k])=>{setPub(p);if(k)setPack(k);setState('ready')});
 },[active,url]);
 const data=pub?.data||pack?.data||null;
 const index=useMemo(()=>data?buildStreetIndex(data.streets):[],[data]);
 return {pub,pack,setPack,data,index,state,origin:pub?pub.origin:pack?'private':null};
}

export default function WasteFinder({source,choice,onChoice,remember,onRemember,wasteURL,streetsURL}:{source:any,choice:WasteChoice|null,onChoice:(c:WasteChoice|null)=>void,remember:boolean,onRemember:(v:boolean)=>void,wasteURL:string,streetsURL:string}){
 const {data,index,state,pack,setPack,origin}=source;
 const [query,setQuery]=useState(''),[house,setHouse]=useState(choice?.house||''),[shown,setShown]=useState(false),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const picker=useRef<HTMLInputElement>(null),houseField=useRef<HTMLInputElement>(null),streetField=useRef<HTMLInputElement>(null);
 useEffect(()=>{setHouse(choice?.house||'')},[choice?.street,choice?.house]);
 const resolved=resolveChoice(index,choice),group=resolved?.group;
 const district=resolved?.status==='ok'?resolved.district:0;
 const day=today(),rhythm=choice?.rhythm||'2';
 const rows=district?upcomingWaste(data,district,rhythm,day):[];
 const entries=rows.map((r:any)=>({id:'mull-'+r.type+'-'+r.date,title:r.type+' rausstellen',date:r.date,location:'Verl',sourceURL:wasteURL}));
 const next=rows[0]?.date,firstBins=next?rows.filter((r:any)=>r.date===next):[];
 const coverage=district?yearCoverage(data,district,day):null;
 const q=query.trim(),suggestions=q.length>=2?suggestStreets(index,q):[];
 function pick(g:any){
  const h=houseFromQuery(q);setQuery('');setShown(false);
  onChoice({street:g.street,house:g.multi?h:'',rhythm});
  if(g.multi&&!h)requestAnimationFrame(()=>houseField.current?.focus());
 }
 function change(){onChoice(null);setQuery('');setHouse('');requestAnimationFrame(()=>streetField.current?.focus())}
 async function load(file?:File){
  if(!file||busy)return;
  setBusy(true);setMessage('');
  try{
   if(file.size>MAX_PRIVATE_WASTE_SIZE)throw Error('Die Datei ist zu groß. Wähle die private Einrichtungsdatei aus dem Chat.');
   const parsed=parsePrivateWaste(await file.text()),text=JSON.stringify({format:PACK_FORMAT,data:parsed});
   const local=await savePrivateWasteOnDevice({text,streetId:'',rhythm});
   setPack({data:parsed,text,streetId:'',rhythm});
   setMessage(local?'Auf diesem Gerät gespeichert. Du kannst jetzt deine Straße eingeben.':'Die Datei wurde geöffnet, aber dieser Browser konnte sie nicht dauerhaft speichern.');
  }catch(e:any){setMessage(e?.message||'Datei konnte nicht geöffnet werden.')}
  finally{setBusy(false)}
 }
 async function forget(){
  setBusy(true);const result=await deletePrivateWasteOnDevice();setBusy(false);
  if(!result.quick||!result.backup){setMessage('Nicht alle Gerätespeicher konnten bestätigt werden. Lösche bei Bedarf die Websitedaten im Browser.');return;}
  setPack(null);setMessage('Die Einrichtungsdatei wurde auf diesem Gerät aus der App entfernt.');
 }
 const official=<p className="waste-official-links"><a href={streetsURL} target="_blank" rel="noopener noreferrer">Straßenverzeichnis der Stadt</a></p>;
 return <section className="own-waste-calendar waste-finder"><p className="waste-city-first"><SourceCredit name="Stadt Verl"/><a className="text-button" href={wasteURL} target="_blank" rel="noopener noreferrer">Abfallkalender der Stadt <span aria-hidden="true">↗</span></a><small>Externe Seite</small></p>
  <input hidden ref={picker} type="file" accept=".json,application/json" aria-label="Einrichtungsdatei auswählen" onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';void load(f)}}/>
  {!data?(state==='ready'?<div className="settings-panel waste-calendar-setup">
   <h2>Abfuhrtermine noch nicht in der App</h2>
   <p>Die Straßensuche ist vorbereitet. Die Termine der Stadt Verl sind in der App noch nicht freigeschaltet. Deinen Abfuhrbezirk und deine Termine findest du bis dahin im offiziellen Abfallkalender der Stadt.</p>
   {official}
  </div>:<p role="status">Abfuhrdaten werden geladen …</p>):<>
   {!choice||!group?<div className="settings-panel waste-street-picker waste-street-search">
    <label htmlFor="waste-street-input">Deine Straße</label>
    <input ref={streetField} id="waste-street-input" type="search" value={query} onChange={e=>setQuery(e.target.value)} autoComplete="off" autoCapitalize="words" spellCheck={false} enterKeyHint="search" placeholder="z. B. Bahnhofstraße" aria-describedby="waste-street-help" aria-controls="waste-street-suggestions"/>
    <p id="waste-street-help" className="small muted">Straße eintippen und Vorschlag antippen. Deine Eingabe bleibt auf diesem Gerät.</p>
    {choice&&!group&&!q&&<p className="notice" role="status">Die gewählte Straße steht nicht mehr im Straßenverzeichnis der Stadt. Bitte wähle sie neu.</p>}
    <div id="waste-street-suggestions" className="waste-suggestions" role="group" aria-label="Vorschläge">
     {suggestions.map((g:any)=><button type="button" key={g.key} className="waste-suggestion" onClick={()=>pick(g)}><MapPin size={19} aria-hidden="true"/><span data-no-translate>{g.street}</span>{g.multi&&<small>Bezirk nach Hausnummer</small>}</button>)}
    </div>
    {q.length>=2&&!suggestions.length&&<div className="notice waste-unknown" role="status"><p><strong>Keine passende Straße gefunden.</strong></p><p>Prüfe die Schreibweise. Steht deine Straße nicht im Straßenverzeichnis der Stadt Verl, zeigen wir keine Termine an.</p>{official}</div>}
   </div>:<div className="settings-panel waste-street-picker waste-chosen">
    <span className="eyebrow">Deine Straße</span>
    <p className="waste-chosen-street"><strong data-no-translate>{choice.street}{district&&choice.house?' '+choice.house:''}</strong></p>
    {district>0&&<p className="waste-district" role="status">Abfuhrbezirk <strong>{district}</strong></p>}
    <div className="waste-chosen-actions"><button type="button" className="text-button" onClick={change}>Andere Straße wählen</button>{district>0&&group.multi&&<button type="button" className="text-button" onClick={()=>onChoice({...choice,house:''})}>Hausnummer ändern</button>}</div>
    {district?<>
     <label className="waste-remember"><input type="checkbox" checked={remember} onChange={e=>onRemember(e.target.checked)}/>Auswahl auf diesem Gerät merken</label>
     <details className="waste-options"><summary>Graue Tonne: Rhythmus</summary>
      <div className="waste-calendar-fields"><label>Graue Tonne<select value={rhythm} onChange={e=>onChoice({...choice,rhythm:e.target.value})}><option value="2">Alle 2 Wochen</option><option value="4">Alle 4 Wochen</option></select></label></div>
     </details>
    </>:<form className="waste-house-form" onSubmit={e=>{e.preventDefault();onChoice({...choice,house:house.trim()})}}>
     <p>Diese Straße gehört je nach Hausnummer zu verschiedenen Abfuhrbezirken.</p>
     <label htmlFor="waste-house-input">Hausnummer</label>
     <div className="waste-house-row"><input ref={houseField} id="waste-house-input" value={house} onChange={e=>setHouse(e.target.value)} inputMode="text" autoComplete="off" maxLength={8} placeholder="z. B. 12a"/><button type="submit" className="primary-button">Termine anzeigen</button></div>
     {resolved?.status==='invalid-house'&&<p className="notice" role="status">Bitte nur die Hausnummer eingeben, zum Beispiel 12 oder 12a.</p>}
     {resolved?.status==='unclear'&&<div className="notice waste-unclear" role="status"><p><strong>Kein eindeutiger Abfuhrbezirk.</strong></p><p>Für diese Hausnummer nennt das Straßenverzeichnis der Stadt keinen eindeutigen Bezirk. Damit du keine falschen Termine bekommst, zeigen wir keine an. Bitte frag bei der Stadt Verl nach.</p>{official}</div>}
     <details className="waste-options"><summary>Hausnummern laut Straßenverzeichnis</summary><ul className="waste-ranges">{group.entries.filter((e:any)=>e.ranges).map((e:any)=><li key={e.sig}><span>Nr.</span> <span data-no-translate>{e.ranges.map(rangeText).join(', ')}</span><span>:</span> <span>Abfuhrbezirk</span> <strong>{e.district}</strong></li>)}</ul></details>
    </form>}
   </div>}
   {district>0&&<>{next?<div className="settings-panel waste-next"><div><span className="eyebrow">Als Nächstes rausstellen</span><h2>{fmt(next)}</h2></div><div className="waste-next-bins">{firstBins.map((r:any)=><span key={r.type}><Trash2 style={{color:bin(r.type)}} size={28}/><strong>{r.type}{r.extra?' · Zusatzleerung':''}</strong></span>)}</div><CalendarPicker events={entries.filter((e:any)=>e.date===next)} fileName="Verl-Naechste-Abholung.ics" title="Nächste Abholung"/></div>:<div className="notice"><CalendarDays size={20}/>Für deinen Abfuhrbezirk liegen derzeit keine weiteren bestätigten Termine vor. Die Stadt Verl veröffentlicht den neuen Abfallkalender jeweils Ende Dezember.</div>}
    {coverage?.warnNextYear&&rows.length>0&&<p className="notice waste-next-year" role="status"><strong>{coverage.nextYear}</strong><span>:</span> <span>Noch keine bestätigten Termine. Die Stadt Verl veröffentlicht den neuen Abfallkalender jeweils Ende Dezember.</span></p>}
    {rows.length>0&&<details className="event-card-tools"><summary>Alle Abholtermine anzeigen</summary>
     <CalendarPicker events={entries} fileName="Verl-Abfuhrtermine.ics" label="Alle Abholtermine in den Kalender" title="Abholtermine"/>
     <div className="waste-list">{rows.slice(0,shown?rows.length:8).map((r:any,i:number)=><article className="waste-local-row" key={r.date+'|'+r.type}><div><Trash2 size={26} color={bin(r.type)}/><div><strong>{r.type}{r.extra?' · Zusatzleerung':''}</strong><br/><time dateTime={r.date}>{fmt(r.date)}</time></div></div><EventCalendarActions event={entries[i]}/></article>)}</div>
     {rows.length>8&&<button type="button" className="outline-button" onClick={()=>setShown(!shown)}>{shown?'Weniger Termine':'Alle '+rows.length+' Abholungen anzeigen'}</button>}</details>}
    {coverage?.last&&<p className="small muted waste-coverage"><span>Bestätigte Termine bis</span> <time dateTime={coverage.last}>{fmt(coverage.last)}</time></p>}
   </>}
   <p className="small muted waste-source"><span>Quelle: Stadt Verl, Straßenverzeichnis der Abfuhrbezirke und Abfallkalender.</span> {origin==='private'?<span>Aus der Einrichtungsdatei auf diesem Gerät.</span>:<><span>Stand:</span> <time dateTime={data.checkedAt}>{fmtDay(data.checkedAt)}</time>{origin==='cached'&&<span> · Offline gespeichert</span>}</>}</p>
  </>}
  {message&&<p role="status" className="notice">{message}</p>}
  <details className="event-card-tools"><summary>Offiziellen Abfallkalender und Dateiimport öffnen</summary>
   <LocalWasteCalendar wasteURL={wasteURL} streetsURL={streetsURL}/>
   <div className="waste-pack-tools"><p className="small muted">{pack?'Eine Einrichtungsdatei ist auf diesem Gerät gespeichert. Sie wird nicht hochgeladen.':'Hast du eine Einrichtungsdatei für Verl kompakt? Dann kannst du sie hier auf diesem Gerät speichern. Sie wird nicht hochgeladen.'}</p>
    <div className="event-tools-actions"><button type="button" className="outline-button" disabled={busy} onClick={()=>picker.current?.click()}>{busy?'Wird gespeichert …':'Einrichtungsdatei auf diesem Gerät speichern'}</button>{pack&&<button type="button" className="text-button" disabled={busy} onClick={()=>void forget()}>Einrichtungsdatei löschen</button>}</div></div>
  </details>
 </section>;
}
