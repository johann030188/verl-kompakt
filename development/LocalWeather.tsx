import {useEffect,useState} from 'react';
import {Clock,Cloud,CloudDrizzle,CloudFog,CloudLightning,CloudRain,CloudSnow,CloudSun,Sun,ArrowUpRight,ChevronDown,ShieldCheck,TriangleAlert,Info} from 'lucide-react';
import {appLocale} from './language.mjs';
import {WARNING_LEVELS,warningState} from './weather-warnings.mjs';

const weatherText=(code:number)=>code===0?'Sonnig':code===1?'Überwiegend klar':code===2?'Teilweise bewölkt':code===3?'Bewölkt':code<=48?'Nebel':code<=57?'Nieselregen':code<=67?'Regen':code<=77?'Schnee':code<=82?'Regenschauer':code<=86?'Schneeschauer':'Gewitter';
const weatherIcon=(code:number)=>code<=1?Sun:code===2?CloudSun:code===3?Cloud:code<=48?CloudFog:code<=57?CloudDrizzle:code<=67?CloudRain:code<=77?CloudSnow:code<=82?CloudRain:code<=86?CloudSnow:CloudLightning;
export default function LocalWeather({weather}:any){
 const [now,setNow]=useState(Date.now);
 useEffect(()=>{const tick=()=>setNow(Date.now());const timer=setInterval(tick,1000);document.addEventListener('visibilitychange',tick);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',tick)}},[]);
 const zone={timeZone:'Europe/Berlin'},locale=appLocale();
 const fresh=Number.isFinite(weather?.temperature)&&Number.isInteger(weather?.code)&&Math.abs(now-Date.parse(weather?.observedAt))<4*60*60*1000;
 // Gemessener Wert (höchstens 3 Stunden alt) geht vor dem berechneten.
 const measured=Number.isFinite(weather?.measured?.temperature)&&now-Date.parse(weather.measured.observedAt)<3*60*60*1000?weather.measured:null;
 const degrees=measured?measured.temperature:fresh?weather.temperature:null,degreesAt=measured?measured.observedAt:fresh?weather.observedAt:null;
 const time=new Intl.DateTimeFormat(locale,{...zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const when=new Intl.DateTimeFormat(locale,{...zone,weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const alerts=warningState(weather?.warnings,now),page=alerts.page;
 const clockTime=new Intl.DateTimeFormat(locale,{...zone,hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 // Vorhersage: nur Tage ab heute und nur, wenn der Abruf höchstens 36 Stunden alt ist.
 const today=new Intl.DateTimeFormat('sv-SE',zone).format(now);
 const dayName=new Intl.DateTimeFormat(locale,{timeZone:'UTC',weekday:'short',day:'2-digit',month:'2-digit'});
 const days=now-Date.parse(weather?.forecast?.checkedAt)<36*60*60*1000?(weather.forecast.days||[]).filter((d:any)=>d.date>=today):[];
 const source=<a href="https://open-meteo.com/" target="_blank" rel="noreferrer" aria-label="Wetterquelle Open-Meteo"><span data-no-translate>Open-Meteo (CC BY 4.0)</span><ArrowUpRight size={13} aria-hidden="true"/></a>;
 // Compact: time and weather in one line, warning status and sources below. Labels stay for screen readers.
 return <aside className="local-now local-now-compact" aria-label="Wetter und Ortszeit in Verl">
  {/* Active official warnings first: they must stay on the first screen. */}
  {alerts.items.map((w:any)=><details key={w.id} className={'local-warning level-'+w.level}><summary><TriangleAlert size={17} aria-hidden="true"/><strong>{WARNING_LEVELS[w.level]}</strong><span lang="de" data-no-translate>{w.headline}</span>{w.onset&&Date.parse(w.onset)>now&&<small><span>Gültig ab</span> <time data-no-translate dateTime={w.onset}>{when.format(new Date(w.onset))}</time></small>}{w.expires&&<small><span>Gültig bis</span> <time data-no-translate dateTime={w.expires}>{when.format(new Date(w.expires))}</time></small>}</summary>{w.description&&<p lang="de" data-no-translate>{w.description}</p>}{w.instruction&&<p lang="de" data-no-translate className="local-warning-instruction">{w.instruction}</p>}<p className="local-warning-source"><span>Amtlicher Text des Deutschen Wetterdienstes (Deutsch).</span> <a href={page} target="_blank" rel="noreferrer">Warnungen für Verl beim DWD<ArrowUpRight size={13} aria-hidden="true"/></a></p></details>)}
  <details className="local-weather-details"><summary aria-label="Wetter und Quellen"><div className="local-now-row">
   <span className="local-now-time"><Clock size={17} aria-hidden="true"/><span className="sr-only">Uhrzeit in Verl</span> <time dateTime={new Date(now).toISOString()} data-no-translate>{clockTime.format(now)}</time></span>
   <span className="local-weather"><CloudSun size={18} aria-hidden="true"/><span className="sr-only">Wetter</span>{degrees!==null?<strong data-no-translate>{Math.round(degrees)} °C</strong>:<span>Derzeit nicht aktuell</span>}</span>
  </div>{days.length?<span className="local-forecast-hint"><span>Vorhersage</span><ChevronDown size={16} aria-hidden="true"/></span>:<Info size={16} aria-hidden="true"/>}</summary><div className="local-weather-expanded">{fresh&&<p>{weatherText(weather.code)}</p>}
  {degrees!==null&&<p className="local-temp-origin">{measured?<><span>Gemessen an der Station</span> <strong data-no-translate>{measured.station} ({measured.distanceKm} km)</strong></>:<span>Temperatur berechnet, gerade keine Messung</span>}</p>}
  {days.length>0&&<ul className="local-forecast" aria-label="Vorhersage für die nächsten Tage">{days.map((d:any)=>{const Icon=weatherIcon(d.code);return <li key={d.date}>
   <span className="local-forecast-day" data-no-translate>{dayName.format(new Date(d.date+'T12:00:00Z'))}</span><Icon size={19} aria-hidden="true"/>
   <span className="local-forecast-text"><span>{weatherText(d.code)}</span>{d.rain!==undefined&&<small><span>Regenrisiko</span> <span data-no-translate>{d.rain} %</span></small>}</span>
   <span className="local-forecast-temp"><span className="sr-only">Höchstwert</span><strong data-no-translate>{Math.round(d.max)}°</strong><span className="sr-only">Tiefstwert</span><span data-no-translate>{Math.round(d.min)}°</span></span>
  </li>})}</ul>}
  {alerts.status==='ok'&&!alerts.items.length&&<div className="local-warnings-none"><ShieldCheck size={16} aria-hidden="true"/><span>Keine amtliche Wetterwarnung für Verl</span><a href={page} target="_blank" rel="noreferrer" aria-label="Warnungen für Verl beim DWD"><span data-no-translate>DWD</span><ArrowUpRight size={13} aria-hidden="true"/></a></div>}
  {alerts.status==='stale'&&<div className="local-warnings-stale"><Info size={16} aria-hidden="true"/><span>Warnstatus des DWD derzeit nicht bestätigt</span>{alerts.checkedAt&&<small><span>Stand</span> <time data-no-translate dateTime={alerts.checkedAt}>{when.format(new Date(alerts.checkedAt))}</time></small>}<a href={page} target="_blank" rel="noreferrer"><span>Warnungen für Verl beim DWD</span><ArrowUpRight size={13} aria-hidden="true"/></a></div>}
  <div className="local-now-source">{degreesAt&&<small><span>Stand</span> <time data-no-translate dateTime={degreesAt}>{time.format(new Date(degreesAt))}</time></small>}{measured&&<a href="https://brightsky.dev/" target="_blank" rel="noreferrer" aria-label="Messdaten: Deutscher Wetterdienst"><span data-no-translate>Deutscher Wetterdienst (Bright Sky)</span><ArrowUpRight size={13} aria-hidden="true"/></a>}{source}</div>
 </div></details></aside>;
}
