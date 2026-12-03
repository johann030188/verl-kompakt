import {searchScore} from './search-utils.mjs';
import {citySearchTerm,matchesSearch} from './language.mjs';

export const DIRECTORY_GROUPS=['Alle','Ämter','Bibliothek','Lebensmittel','Bäckereien & Cafés','Restaurants','Non-Food','Drogerie & Gesundheit','Entsorgung'];
const adaptCategory=x=>x.category==='Einkaufen'?(/rossmann|drogerie/i.test(x.title)?'Drogerie & Gesundheit':'Lebensmittel'):x.category;
export function openingDirectory(data={},restaurants={}){
 const entries=[...(data?.items||[]).map(x=>({...x,category:adaptCategory(x)})),...(restaurants?.items||[]).map(x=>({...x,category:'Restaurants'}))];
 return [...new Map(entries.filter(x=>x.title&&x.id&&/^https:\/\//.test(x.sourceURL||'')).map(x=>[x.id,x])).values()];
}
export function findDirectoryPlaces(items,{group='Alle',query=''}={}){
 const raw=String(query||'').trim();
 const term=citySearchTerm(raw);
 const selected=items.filter(x=>group==='Alle'||x.category===group);
 if(!raw)return selected;
 return selected.map(x=>({x,score:searchScore(term,x.title||'')*3+searchScore(term,[x.title,x.address,x.category,x.aliases,x.cuisine].filter(Boolean).join(' '))+(matchesSearch(raw,[x.title,x.address,x.category,x.aliases].filter(Boolean).join(' '))?10:0)})).filter(r=>r.score>0).sort((a,b)=>b.score-a.score).map(r=>r.x);
}
