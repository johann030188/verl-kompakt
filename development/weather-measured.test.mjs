import test from 'node:test';
import assert from 'node:assert/strict';
import {measuredURL,parseMeasured} from '../weather-measured.mjs';
const now=Date.parse('2026-12-22T18:40:00Z');
const sample=()=>({weather:{source_id:1,timestamp:'2026-12-22T18:00:00+00:00',temperature:3.4},
 sources:[{id:1,station_name:'GUETERSLOH',observation_type:'synop',distance:11240},{id:2,station_name:'Bielefeld-Deppendorf',observation_type:'synop',distance:21800}]});

test('Messwert: Temperatur mit Station, Entfernung und Messzeit',()=>{
 assert.match(measuredURL(),/^https:\/\/api\.brightsky\.dev\/current_weather\?lat=51\.88&lon=8\.51&max_dist=35000$/);
 assert.deepEqual(parseMeasured(sample(),now),{temperature:3.4,observedAt:'2026-12-22T18:00:00.000Z',station:'Guetersloh',distanceKm:11});
});
test('Messwert: fehlt der Wert an der nächsten Station, zählt die Station, die wirklich gemessen hat',()=>{
 const s=sample();s.weather.fallback_source_ids={temperature:2};
 assert.equal(parseMeasured(s,now).station,'Bielefeld-Deppendorf');
});
test('Messwert: Vorhersagen, alte, unplausible und zu weit entfernte Werte werden verworfen',()=>{
 const bad=change=>{const s=sample();change(s);return ()=>parseMeasured(s,now);};
 assert.throws(()=>parseMeasured({},now),/plausibler/);
 assert.throws(bad(s=>s.weather.temperature=null),/plausibler/);
 assert.throws(bad(s=>s.weather.timestamp='2026-12-22T15:00:00+00:00'),/veraltet/);
 assert.throws(bad(s=>s.sources[0].observation_type='forecast'),/Keine Messstation/);
 assert.throws(bad(s=>s.sources=[]),/Keine Messstation/);
 assert.throws(bad(s=>s.sources[0].distance=60000),/zu weit/);
});
