import {searchNormal,searchScore} from './search-utils.mjs';
export function canonicalSearch(value){
 const key=searchNormal(value);
 return ({'аптека':'Apotheke','аптеки':'Apotheke',garbage:'Abfall',trash:'Abfall'})[key]||value;
}
export function searchPriority(value){
 const q=searchNormal(canonicalSearch(value));
 if(['schule','schulen'].includes(q))return 'abc-schulen';
 if(['arzt','arzte'].includes(q))return 'abc-aerzte';
 if(searchScore(q,'Bibliothek')>=25)return 'bibliothek-verl';
 return '';
}
