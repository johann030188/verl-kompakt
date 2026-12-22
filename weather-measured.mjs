// Gemessene Temperatur der nächsten Station des Deutschen Wetterdienstes, geliefert über Bright Sky
// (kostenlos, ohne Schlüssel). Abruf nur durch den stündlichen Ablauf, nicht durch die Geräte der Besucher.
export const MEASURED_MAX_KM=35;
export const measuredURL=()=>'https://api.brightsky.dev/current_weather?lat=51.88&lon=8.51&max_dist='+MEASURED_MAX_KM*1000;
// Stationsnamen kommen teils in Großbuchstaben.
const tidy=name=>name===name.toUpperCase()?name.toLowerCase().replace(/(^|[\s\/(.-])(\p{L})/gu,(_,a,b)=>a+b.toUpperCase()):name;
export function parseMeasured(json,now=Date.now()){
 const w=json?.weather,id=w?.fallback_source_ids?.temperature??w?.source_id;
 const source=(Array.isArray(json?.sources)?json.sources:[]).find(s=>s?.id===id);
 const time=Date.parse(w?.timestamp);
 if(!Number.isFinite(w?.temperature)||w.temperature<-40||w.temperature>50)throw Error('Kein plausibler Messwert');
 if(!(now-time<=2*60*60*1000&&time-now<=15*60*1000))throw Error('Messwert veraltet');
 if(!source?.station_name||source.observation_type==='forecast')throw Error('Keine Messstation');
 if(!(source.distance<=MEASURED_MAX_KM*1000))throw Error('Station zu weit entfernt');
 return {temperature:w.temperature,observedAt:new Date(time).toISOString(),station:tidy(String(source.station_name).trim()),distanceKm:Math.round(source.distance/1000)};
}
