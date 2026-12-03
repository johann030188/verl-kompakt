import extras from './directory-extras.json' with {type:'json'};
import {searchScore} from './search-utils.mjs';
import {citySearchTerm,matchesSearch} from './language.mjs';

export const DIRECTORY_GROUPS=['Alle','Ämter','Bibliothek','Lebensmittel','Bäckereien & Cafés','Eisdielen','Restaurants','Bekleidung','Non-Food','Friseure','Banken','Versicherungen','Coworking','Drogerie & Gesundheit','Entsorgung'];
const adaptCategory=x=>x.id==='modehaus-starp'?'Bekleidung':x.category==='Einkaufen'?(/rossmann|drogerie/i.test(x.title)?'Drogerie & Gesundheit':'Lebensmittel'):x.category;
export function openingDirectory(data={},restaurants={}){
 const entries=[...extras,...(data?.items||[]).map(x=>({...x,category:adaptCategory(x)})),...(restaurants?.items||[]).map(x=>({...x,category:'Restaurants'}))];
 return [...new Map(entries.filter(x=>x.title&&x.id&&/^https:\/\//.test(x.sourceURL||'')).map(x=>[x.id,x])).values()];
}
export function findDirectoryPlaces(items,{group='Alle',query=''}={}){
 const raw=String(query||'').trim();
 const term=directoryTerm(raw);
 const selected=items.filter(x=>group==='Alle'||x.category===group);
 if(!raw)return selected.sort((a,b)=>DIRECTORY_GROUPS.indexOf(a.category)-DIRECTORY_GROUPS.indexOf(b.category)||a.title.localeCompare(b.title,'de'));
 return selected.map(x=>({x,score:searchScore(term,x.title||'')*3+searchScore(term,[x.title,x.address,x.category,x.aliases,x.cuisine].filter(Boolean).join(' '))+(matchesSearch(raw,[x.title,x.address,x.category,x.aliases].filter(Boolean).join(' '))?10:0)})).filter(r=>r.score>0).sort((a,b)=>b.score-a.score).map(r=>r.x);
}

const RU_GROUP_SEARCH={банки:'Banken',банк:'Banken',страхование:'Versicherungen',парикмахерские:'Friseure',парикмахерская:'Friseure',коворкинг:'Coworking',одежда:'Bekleidung',мороженое:'Eisdielen',пекарни:'Bäckereien',пекарня:'Bäckerei',шумахер:'Schumacher'};
export const directoryTerm=value=>RU_GROUP_SEARCH[String(value||'').trim().toLowerCase()]||citySearchTerm(value);
