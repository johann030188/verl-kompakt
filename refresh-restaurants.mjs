// Gleicht die Zeiten-Abschnitte der Restaurantseiten mit dem geprüften Stand ab (siehe restaurant-check-source.mjs).
// Läuft im stündlichen Ablauf mit, fragt jede Restaurantseite aber höchstens alle 12 Stunden an.
import {readFile,writeFile,rename} from 'node:fs/promises';
import {refreshRestaurantChecks} from './restaurant-check-source.mjs';

const path=new URL('./restaurants.json',import.meta.url);
const previous=JSON.parse(await readFile(path,'utf8'));
const data=await refreshRestaurantChecks(previous);
const temporary=new URL('./restaurants.json.tmp',import.meta.url);
await writeFile(temporary,JSON.stringify(data,null,2)+'\n');
await rename(temporary,path);
for(const item of data.items){const c=item.hoursCheck;if(c?.lastRunAt!==previous.items.find(x=>x.id===item.id)?.hoursCheck?.lastRunAt)console.log(`${item.id}: ${c.status}${c.error?' — '+c.error:''}${c.status==='pending'||c.status==='changed'?' — Zeiten-Abschnitt: '+c.candidate.tokens.slice(0,300):''}`);}
