import test from 'node:test';
import assert from 'node:assert/strict';
import {FORECAST_DAYS,forecastURL,parseForecast} from '../weather-forecast.mjs';
const sample=()=>({daily:{time:[22,23,24,25,26,27,28].map(d=>'2026-12-'+d),weather_code:[3,61,71,0,2,45,95],
 temperature_2m_max:[6.4,7,2,3,4,5,8],temperature_2m_min:[1.2,2,-1,-3,0,1,2],precipitation_probability_max:[10,80,60,0,5,null,90]}});

test('Vorhersage: sieben Tage aus derselben Quelle wie die Temperatur',()=>{
 assert.match(forecastURL(),/^https:\/\/api\.open-meteo\.com\/v1\/forecast\?latitude=51\.88&longitude=8\.51&daily=.*forecast_days=7&timezone=Europe%2FBerlin$/);
 const days=parseForecast(sample());
 assert.equal(days.length,FORECAST_DAYS);
 assert.deepEqual(days[0],{date:'2026-12-22',code:3,max:6.4,min:1.2,rain:10});
 assert.ok(!('rain' in days[5]),'fehlendes Regenrisiko wird weggelassen, nicht erfunden');
});
test('Vorhersage: unvollständige oder unplausible Antworten werden verworfen',()=>{
 assert.throws(()=>parseForecast({}),/Unvollständige/);
 const short=sample();short.daily.time.pop();assert.throws(()=>parseForecast(short),/Unvollständige/);
 const hole=sample();hole.daily.temperature_2m_max[2]=null;assert.throws(()=>parseForecast(hole),/Unplausible/);
 const swapped=sample();swapped.daily.temperature_2m_min[0]=20;assert.throws(()=>parseForecast(swapped),/Unplausible/);
});
