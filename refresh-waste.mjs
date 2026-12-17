// Erstellt abfall.json für die Straßensuche des Abfallkalenders: Straßenverzeichnis der Abfuhrbezirke und
// Abfuhrtermine aus dem digitalen Abfallkalender der Stadt Verl (alle Bezirke, alle Tonnen, laufendes und – sobald
// veröffentlicht – folgendes Jahr). Läuft nur, wenn WASTE_DIRECTORY_PUBLIC in public-data-policy.mjs eingeschaltet ist.
// Höchstens alle 12 Stunden. Scheitert ein Abruf, bleibt der letzte geprüfte Stand erhalten.
import {readFile,writeFile,rename,rm} from 'node:fs/promises';
import {streets,waste,URLS} from './sources.mjs';
import {WASTE_DIRECTORY_PUBLIC,publicWaste} from './public-data-policy.mjs';

const path=new URL('./abfall.json',import.meta.url);
if(!WASTE_DIRECTORY_PUBLIC){
 await rm(path,{force:true});
 console.log('Abfuhrdaten: Veröffentlichung nicht freigegeben (Zustimmung der Stadt Verl fehlt) – keine abfall.json.');
 process.exit(0);
}
let previous=null;try{previous=JSON.parse(await readFile(path,'utf8'))}catch{}
if(previous&&Date.now()-Date.parse(previous.checkedAt)<12*3600e3&&process.env.WASTE_FORCE!=='1'){console.log('Abfuhrdaten: zuletzt geprüft '+previous.checkedAt+' – noch aktuell.');process.exit(0)}
try{
 const [rows,dates]=await Promise.all([streets(),waste()]);
 const data=publicWaste(rows,dates,{sourceURL:URLS.waste,streetsURL:URLS.streets});
 const temporary=new URL('./abfall.json.tmp',import.meta.url);
 await writeFile(temporary,JSON.stringify(data)+'\n');
 await rename(temporary,path);
 const years=[...new Set(data.dates.map(d=>d.date.slice(0,4)))].join(', ');
 console.log(`Abfuhrdaten: ${data.streets.length} Straßenzeilen, ${data.dates.length} Termine (${years}), bestätigt bis ${data.through}.`);
}catch(e){
 console.error('Abfuhrdaten nicht aktualisiert: '+e.message+(previous?' – letzter Stand vom '+previous.checkedAt+' bleibt.':''));
 process.exitCode=1;
}
