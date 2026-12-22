// Suchvorschläge: nur aus den vorhandenen Einträgen, Kategorien und App-Bereichen, komplett auf dem Gerät.
// Nichts wird gespeichert oder verschickt.
import {appSearchRecords} from './app-search.mjs';
import {excludedService} from './city-search.mjs';
import {CATEGORY_TERMS,DIRECTORY_GROUPS,FOOD_CATEGORIES,FOOD_GROUP,directoryTerm,hasDirectoryCategory,openingDirectory} from './opening-directory.mjs';
import {searchNormal,searchScore,wordDistance} from './search-utils.mjs';

export const SUGGESTION_LIMIT=5;
const SECTION_IDS=new Set(['waste','mobility']);
const stop=new Set(['wo','der','die','das','in','im','am','und','fur','mit','verl']);
const TYPE_ORDER={category:0,section:1,place:2};

// Die Liste wird je Datenstand einmal gebaut, damit das Tippen flüssig bleibt.
const cache=new WeakMap();
function candidates(data,today){
 const known=cache.get(data);if(known?.today===today)return known.list;
 const records=appSearchRecords(data,today),places=openingDirectory(data.openingHours,data.restaurants);
 const byId=new Map(places.map(x=>[x.id,x]));
 const out=[];
 for(const group of DIRECTORY_GROUPS){
  if(group==='Alle')continue;
  if(!places.some(x=>group===FOOD_GROUP?FOOD_CATEGORIES.includes(x.category):hasDirectoryCategory(x,group)))continue;
  out.push({key:'category:'+group,type:'category',title:group,hint:'Kategorie',group,words:CATEGORY_TERMS[group]||''});
 }
 for(const record of records){
  const place=['openings','rooms','restaurants'].includes(record.section)?byId.get(record.id):null;
  if(place)out.push({key:'place:'+record.id,type:'place',title:record.title,hint:place.category,record,words:[place.aliases,place.category,place.cuisine,place.address].filter(Boolean).join(' ')});
  else if(record.kind==='Suchbereich'||SECTION_IDS.has(record.id))out.push({key:'section:'+record.id,type:'section',title:record.title,hint:'Bereich',record,words:record.aliases||''});
 }
 cache.set(data,{today,list:out});
 return out;
}

// Reihenfolge: genauer Name, Namensanfang, Wortanfänge im Namen, Teil des Namens, Synonyme, zuletzt Tippfehler.
function rank(item,query){
 const q=searchNormal(query),compact=q.replaceAll(' ','');
 const title=searchNormal(item.title),words=title.split(' ');
 const all=searchNormal(item.title+' '+item.words).split(' ');
 const tokens=q.split(' ').filter(t=>t&&!stop.has(t)),wanted=tokens.length?tokens:q.split(' ');
 if(title===q)return 1000;
 if(title.replaceAll(' ','').startsWith(compact))return 900;
 if(wanted.every(t=>words.some(w=>w.startsWith(t))))return 800;
 if(compact.length>=3&&title.replaceAll(' ','').includes(compact))return 600;
 if(wanted.every(t=>all.some(w=>w.startsWith(t))))return 500;
 if(compact.length<4)return 0;
 if(wanted.every(t=>words.some(w=>w.startsWith(t)||t.length>=4&&wordDistance(t,w.slice(0,t.length))<=1)))return 300;
 if(searchScore(q,item.title)>0)return 250;
 return searchScore(q,item.title+' '+item.words)>0?200:0;
}

export function searchSuggestions(query,data,today){
 const raw=String(query||'').trim();
 if(raw.length<2||excludedService(raw))return [];
 const term=directoryTerm(raw);
 let found=candidates(data,today).map(x=>({...x,score:rank(x,term)})).filter(x=>x.score>0);
 // Gibt es echte Treffer, werden keine Tippfehler-Vermutungen dazugemischt.
 if(found.some(x=>x.score>=500))found=found.filter(x=>x.score>=500);
 found.sort((a,b)=>b.score-a.score||TYPE_ORDER[a.type]-TYPE_ORDER[b.type]||a.title.localeCompare(b.title,'de'));
 return found.filter((x,i,all)=>all.findIndex(y=>y.title===x.title&&y.type===x.type)===i).slice(0,SUGGESTION_LIMIT);
}
