import {readFile,writeFile} from 'node:fs/promises';
import {dwdWarningsURL,parseDwdWarnings,nextWarningsState} from './dwd-warnings.mjs';
import {forecastURL,parseForecast} from './weather-forecast.mjs';
import {measuredURL,parseMeasured} from './weather-measured.mjs';
const file=new URL('./weather.json',import.meta.url);
const url='https://api.open-meteo.com/v1/forecast?latitude=51.88&longitude=8.51&current=temperature_2m,weather_code&timezone=GMT';
let previous={};try{previous=JSON.parse(await readFile(file,'utf8'))}catch{}
const next={...previous};
try {
 const response=await fetch(url,{signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error('HTTP '+response.status);
 const w=(await response.json()).current;
 const observedAt=new Date(w?.time+'Z').toISOString();
 if (!Number.isFinite(w.temperature_2m)||!Number.isInteger(w.weather_code)||Math.abs(Date.now()-Date.parse(observedAt))>3600000)throw Error('Unplausibler Wetterstand');
 Object.assign(next,{temperature:w.temperature_2m,code:w.weather_code,observedAt});
} catch(error) {
 console.warn('Wetterabruf fehlgeschlagen: '+error.message+'; vorhandener Stand bleibt erhalten.');
}
// 7-Tage-Vorhersage. Schlägt der Abruf fehl, bleibt die letzte Vorhersage mit ihrem Prüfzeitpunkt erhalten.
try {
 const response=await fetch(forecastURL(),{signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error('HTTP '+response.status);
 next.forecast={checkedAt:new Date().toISOString(),days:parseForecast(await response.json())};
} catch(error) {
 console.warn('Vorhersage fehlgeschlagen: '+error.message+'; vorhandener Stand bleibt erhalten.');
}
// Gemessene Temperatur. Schlägt der Abruf fehl, bleibt der letzte Messwert stehen; die App zeigt ihn nur, solange er frisch ist.
let body;
try {
 const response=await fetch(measuredURL(),{signal:AbortSignal.timeout(15000),headers:{accept:'application/json'}});
 if(!response.ok)throw Error('HTTP '+response.status);
 body=await response.json();
 next.measured=parseMeasured(body);
 console.log('Messwert: '+next.measured.temperature+' °C, '+next.measured.station+' ('+next.measured.distanceKm+' km)');
} catch(error) {
 console.warn('Messwert fehlgeschlagen: '+error.message+(body?' (Felder: '+Object.keys(body)+' / '+Object.keys(body.weather||{})+')':'')+'; vorhandener Stand bleibt erhalten.');
}
// Official DWD warnings for Verl. A failed check keeps the last confirmed warnings and says so.
try {
 const response=await fetch(dwdWarningsURL(),{signal:AbortSignal.timeout(15000),headers:{accept:'application/json'}});
 if(!response.ok)throw Error('HTTP '+response.status);
 next.warnings=nextWarningsState(previous.warnings,{ok:true,items:parseDwdWarnings(await response.json())});
 console.log('DWD-Warnungen für Verl: '+next.warnings.items.length);
} catch(error) {
 next.warnings=nextWarningsState(previous.warnings,{ok:false,error:error.message});
 console.warn('DWD-Warnabruf fehlgeschlagen: '+error.message+'; letzter bestätigter Stand bleibt erhalten.');
}
await writeFile(file,JSON.stringify(next,null,2)+'\n');
