// 7-Tage-Vorhersage für Verl von Open-Meteo, derselben Quelle wie die aktuelle Temperatur.
// Abruf nur durch den stündlichen Ablauf (refresh-weather.mjs), nicht durch die Geräte der Besucher.
export const FORECAST_DAYS=7;
export const forecastURL=()=>'https://api.open-meteo.com/v1/forecast?latitude=51.88&longitude=8.51&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days='+FORECAST_DAYS+'&timezone=Europe%2FBerlin';
export function parseForecast(json){
 const d=json?.daily;
 const days=(Array.isArray(d?.time)?d.time:[]).map((date,i)=>{
  const code=d.weather_code?.[i],max=d.temperature_2m_max?.[i],min=d.temperature_2m_min?.[i],rain=d.precipitation_probability_max?.[i];
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isInteger(code)||!Number.isFinite(max)||!Number.isFinite(min)||min>max)throw Error('Unplausible Vorhersage');
  return {date,code,max,min,...(Number.isFinite(rain)&&rain>=0&&rain<=100?{rain}:{})};
 });
 if(days.length!==FORECAST_DAYS)throw Error('Unvollständige Vorhersage');
 return days;
}
