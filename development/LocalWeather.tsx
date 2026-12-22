import {useEffect,useState} from 'react';
import {Clock,CloudSun,ArrowUpRight,ShieldCheck,TriangleAlert,Info} from 'lucide-react';
import {appLocale} from './language.mjs';
import {WARNING_LEVELS,warningState} from './weather-warnings.mjs';

const weatherText=(code:number)=>code===0?'Sonnig':code===1?'Überwiegend klar':code===2?'Teilweise bewölkt':code===3?'Bewölkt':code<=48?'Nebel':code<=57?'Nieselregen':code<=67?'Regen':code<=77?'Schnee':code<=82?'Regenschauer':code<=86?'Schneeschauer':'Gewitter';
export default function LocalWeather({weather}:any){
 const [now,setNow]=useState(Date.now);
 useEffect(()=>{const tick=()=>setNow(Date.now());const timer=setInterval(tick,1000);document.addEventListener('visibilitychange',tick);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',tick)}},[]);
 const zone={timeZone:'Europe/Berlin'},locale=appLocale();
 const fresh=Number.isFinite(weather?.temperature)&&Number.isInteger(weather?.code)&&Math.abs(now-Date.parse(weather?.observedAt))<4*60*60*1000;
 const time=new Intl.DateTimeFormat(locale,{...zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const when=new Intl.DateTimeFormat(locale,{...zone,weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const alerts=warningState(weather?.warnings,now),page=alerts.page;
 const source=<a href="https://open-meteo.com/" target="_blank" rel="noreferrer" aria-label="Wetterquelle Open-Meteo"><span data-no-translate>Open-Meteo (CC BY 4.0)</span><ArrowUpRight size={13} aria-hidden="true"/></a>;
 // Compact: time and weather in one line, warning status and sources below. Labels stay for screen readers.
 return <aside className="local-now local-now-compact" aria-label="Wetter und Ortszeit in Verl">
  {/* Active official warnings first: they must stay on the first screen. */}
  {alerts.items.map((w:any)=><details key={w.id} className={'local-warning level-'+w.level}><summary><TriangleAlert size={17} aria-hidden="true"/><strong>{WARNING_LEVELS[w.level]}</strong><span lang="de" data-no-translate>{w.headline}</span>{w.onset&&Date.parse(w.onset)>now&&<small><span>Gültig ab</span> <time data-no-translate dateTime={w.onset}>{when.format(new Date(w.onset))}</time></small>}{w.expires&&<small><span>Gültig bis</span> <time data-no-translate dateTime={w.expires}>{when.format(new Date(w.expires))}</time></small>}</summary>{w.description&&<p lang="de" data-no-translate>{w.description}</p>}{w.instruction&&<p lang="de" data-no-translate className="local-warning-instruction">{w.instruction}</p>}<p className="local-warning-source"><span>Amtlicher Text des Deutschen Wetterdienstes (Deutsch).</span> <a href={page} target="_blank" rel="noreferrer">Warnungen für Verl beim DWD<ArrowUpRight size={13} aria-hidden="true"/></a></p></details>)}
  <details className="local-weather-details"><summary aria-label="Wetter und Quellen"><div className="local-now-row">
   <span className="local-now-time"><Clock size={17} aria-hidden="true"/><span className="sr-only">Uhrzeit in Verl</span> <time dateTime={new Date(now).toISOString()} data-no-translate>{time.format(now)}</time></span>
   <span className="local-weather"><CloudSun size={18} aria-hidden="true"/><span className="sr-only">Wetter</span>{fresh?<><strong data-no-translate>{Math.round(weather.temperature)} °C</strong></>:<span>Derzeit nicht aktuell</span>}</span>
  </div><Info size={16} aria-hidden="true"/></summary><div className="local-weather-expanded">{fresh&&<p>{weatherText(weather.code)}</p>}
  {alerts.status==='ok'&&!alerts.items.length&&<div className="local-warnings-none"><ShieldCheck size={16} aria-hidden="true"/><span>Keine amtliche Wetterwarnung für Verl</span><a href={page} target="_blank" rel="noreferrer" aria-label="Warnungen für Verl beim DWD"><span data-no-translate>DWD</span><ArrowUpRight size={13} aria-hidden="true"/></a></div>}
  {alerts.status==='stale'&&<div className="local-warnings-stale"><Info size={16} aria-hidden="true"/><span>Warnstatus des DWD derzeit nicht bestätigt</span>{alerts.checkedAt&&<small><span>Stand</span> <time data-no-translate dateTime={alerts.checkedAt}>{when.format(new Date(alerts.checkedAt))}</time></small>}<a href={page} target="_blank" rel="noreferrer"><span>Warnungen für Verl beim DWD</span><ArrowUpRight size={13} aria-hidden="true"/></a></div>}
  <div className="local-now-source">{fresh&&<small><span>Stand</span> <time data-no-translate dateTime={weather.observedAt}>{time.format(new Date(weather.observedAt))}</time></small>}{source}</div>
 </div></details></aside>;
}
