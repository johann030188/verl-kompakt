import {useEffect,useRef,useState} from 'react';
import {Clock,RefreshCw,Info} from 'lucide-react';
import {appLocale} from './language.mjs';
import {NEWS_REFRESH_MS,fetchNewsFeed} from './news-feed.mjs';
import './news-freshness.css';
const NEWS_STALE_MS=3*60*60*1000;
const stamp=(d:string)=>d?new Date(d).toLocaleString(appLocale(),{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'}):'—';
export default function NewsFreshness({base,checkedAt,onFeed,compact=false,hidePanel=false}:any){
 const [busy,setBusy]=useState(false),[failed,setFailed]=useState(false),[loadedAt,setLoadedAt]=useState('');const callback=useRef(onFeed),refreshRef=useRef<()=>void>(()=>{});callback.current=onFeed;
 useEffect(()=>{let lastSuccess=0;let alive=true,inFlight=false,controller:AbortController|null=null;
  async function refresh(){if(!alive||inFlight||document.visibilityState!=='visible')return;if(!navigator.onLine){setFailed(true);return;}inFlight=true;setBusy(true);controller=new AbortController();const timeout=setTimeout(()=>controller?.abort(),12000);try{const feed=await fetchNewsFeed(base,{signal:controller.signal});if(alive){lastSuccess=Date.now();callback.current(feed);setLoadedAt(feed.loadedAt);setFailed(false);}}catch{if(alive)setFailed(true);}finally{clearTimeout(timeout);inFlight=false;if(alive)setBusy(false);}}
  refreshRef.current=refresh;refresh();const timer=setInterval(refresh,NEWS_REFRESH_MS),resume=()=>{if(document.visibilityState==='visible'&&Date.now()-lastSuccess>=NEWS_REFRESH_MS)refresh()},offline=()=>setFailed(true);window.addEventListener('online',resume);window.addEventListener('offline',offline);document.addEventListener('visibilitychange',resume);return()=>{alive=false;controller?.abort();clearInterval(timer);window.removeEventListener('online',resume);window.removeEventListener('offline',offline);document.removeEventListener('visibilitychange',resume);refreshRef.current=()=>{};};
 },[base]);
 if(hidePanel)return null;
 const lastChecked=Date.parse(checkedAt);
 const stale=!Number.isFinite(lastChecked)||Date.now()-lastChecked>NEWS_STALE_MS;
 const explanation=<><p>Bestätigte neue Meldungen erscheinen nach der Veröffentlichung.</p><small>Veröffentlichte Daten werden automatisch alle drei Stunden neu geladen.</small>{loadedAt&&<p><span>App-Daten geladen:</span> <time data-no-translate>{stamp(loadedAt)}</time></p>}</>;
 return <section className={'news-freshness'+(compact?' news-freshness-compact':'')} aria-label="Aktualität der Nachrichten"><div className="news-freshness-top"><div className="news-check-heading"><strong><Clock size={18}/><span>Nachrichten redaktionell geprüft:</span></strong><time data-no-translate>{stamp(checkedAt)}</time></div><button className="text-button" disabled={busy} onClick={()=>refreshRef.current()}><RefreshCw size={16}/>{busy?'Nachrichten werden geladen …':'Nachrichten jetzt laden'}</button></div>{compact?<details><summary>So werden die Nachrichten aktualisiert</summary>{explanation}</details>:explanation}{(failed||stale)&&<p className="news-check-warning" role="status"><Info size={17}/><span>{failed?'Neue Nachrichten konnten gerade nicht geladen werden. Der gespeicherte Stand bleibt sichtbar.':!Number.isFinite(lastChecked)?'Für die redaktionelle Nachrichtenprüfung liegt noch kein bestätigter Prüfzeitpunkt vor.':'Die letzte bestätigte redaktionelle Prüfung liegt mehr als 3 Stunden zurück.'}</span></p>}</section>;
}
