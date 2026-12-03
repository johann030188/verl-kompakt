import {useEffect,useState} from 'react';
import {Clock,CloudSun,ArrowUpRight} from 'lucide-react';
import {appLocale} from './language.mjs';

const weatherText=(code:number)=>code===0?'Sonnig':code===1?'Überwiegend klar':code===2?'Teilweise bewölkt':code===3?'Bewölkt':code<=48?'Nebel':code<=57?'Nieselregen':code<=67?'Regen':code<=77?'Schnee':code<=82?'Regenschauer':code<=86?'Schneeschauer':'Gewitter';
export default function LocalWeather({weather}:any){
 const [now,setNow]=useState(Date.now);
 useEffect(()=>{const tick=()=>setNow(Date.now());const timer=setInterval(tick,1000);document.addEventListener('visibilitychange',tick);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',tick)}},[]);
 const zone={timeZone:'Europe/Berlin'},locale=appLocale();
 const fresh=Number.isFinite(weather?.temperature)&&Number.isInteger(weather?.code)&&Math.abs(now-Date.parse(weather?.observedAt))<4*60*60*1000;
 const time=new Intl.DateTimeFormat(locale,{...zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 return <aside className="local-now" aria-label="Wetter und Ortszeit in Verl">
  <div><Clock size={17} aria-hidden="true"/><span>Uhrzeit in Verl</span> <time dateTime={new Date(now).toISOString()} data-no-translate>{time.format(now)}</time><small data-no-translate>{new Intl.DateTimeFormat(locale,{...zone,weekday:'short',day:'numeric',month:'short'}).format(now)}</small></div>
  <div className="local-weather"><CloudSun size={18} aria-hidden="true"/><span>Wetter</span>{fresh?<><strong data-no-translate>{Math.round(weather.temperature)} °C</strong><span>{weatherText(weather.code)}</span><small><span>Stand</span> <time data-no-translate dateTime={weather.observedAt}>{time.format(new Date(weather.observedAt))}</time></small></>:<span>Derzeit nicht aktuell</span>}<a href="https://open-meteo.com/" target="_blank" rel="noreferrer" aria-label="Wetterquelle Open-Meteo"><span data-no-translate>Open-Meteo (CC BY 4.0)</span><ArrowUpRight size={13} aria-hidden="true"/></a></div>
 </aside>;
}
