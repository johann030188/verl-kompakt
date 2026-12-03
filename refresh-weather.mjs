import {writeFile} from 'node:fs/promises';
const url='https://api.open-meteo.com/v1/forecast?latitude=51.88&longitude=8.51&current=temperature_2m,weather_code&timezone=GMT';
try {
 const response=await fetch(url,{signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error('HTTP '+response.status);
 const w=(await response.json()).current;
 const observedAt=new Date(w?.time+'Z').toISOString();
 if (!Number.isFinite(w.temperature_2m)||!Number.isInteger(w.weather_code)||Math.abs(Date.now()-Date.parse(observedAt))>3600000)throw Error('Unplausibler Wetterstand');
 await writeFile(new URL('./weather.json',import.meta.url),JSON.stringify({temperature:w.temperature_2m,code:w.weather_code,observedAt},null,2)+'\n');
} catch(error) {
 console.warn('Wetterabruf fehlgeschlagen: '+error.message+'; vorhandener Stand bleibt erhalten.');
}
