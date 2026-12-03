import {policeTopic} from './public-data-policy.mjs';
export const POLICE_RSS='https://www.presseportal.de/rss/dienststelle_23127.rss2';
export const POLICE_LIST='https://www.presseportal.de/blaulicht/nr/23127?search=Verl';
const ALLOWED=/^https:\/\/www\.presseportal\.de\/blaulicht\/pm\/23127\/\d+$/;
const LOCATION=/^(Verl(?:-(?:Kaunitz|Sürenheide|Bornholte(?:-Bahnhof)?|Sende))?|Kaunitz|Sürenheide|Bornholte(?:-Bahnhof)?)\s*\([A-Z]{1,4}\)\s*(?:[-–]|(?=Am\b))/i;
export function actualPlace(text){
 const lead=String(text||'').split(/\(ots\)\s*[-–]?\s*/i)[1];
 if(!lead)return null;const m=lead.trim().match(LOCATION);return m?m[1]:null;
}
function output({title,url,publishedAt,place},checkedAt){const topic=policeTopic(title);if(!topic||!place||!ALLOWED.test(url)||!publishedAt)return null;return {id:'police-'+url.split('/').at(-1),title:topic,source:'Polizei Gütersloh / Presseportal',sourceURL:url,publishedAt,checkedAt,place:'Verl',kind:'source-note',paragraphs:[]};}
export function createPoliceSource({dom,all,txt,decode,getText}){
 const clean=s=>txt(dom(decode(String(s||'').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1'))));
 function parseRSS(xml,checkedAt=new Date().toISOString()){
  if(!/<title>Presseportal.de - Polizei Gütersloh<\/title>/.test(xml)||!xml.includes('<rss'))throw Error('Kein bestätigter RSS-Feed der Polizei Gütersloh');
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m=>{const field=k=>m[1].match(new RegExp('<'+k+'[^>]*>([\\s\\S]*?)<\\/'+k+'>'))?.[1]||'';const body=clean(field('description')),d=new Date(clean(field('pubDate')));return output({title:clean(field('title')),url:clean(field('link')),publishedAt:Number.isFinite(+d)?d.toISOString():null,place:actualPlace(body)},checkedAt)}).filter(Boolean);
 }
 function parseList(html,checkedAt=new Date().toISOString()){
  const root=dom(html),cards=all(root,n=>n.tag==='article');if(!cards.length)throw Error('Polizeiliste nicht auswertbar');
  return cards.map(card=>{const heading=all(card,n=>n.tag==='h3')[0],a=heading&&all(heading,n=>n.tag==='a')[0],text=txt(card),date=text.match(/(\d{2})\.(\d{2})\.(\d{4})/);return output({title:txt(heading),url:a?new URL(a.attrs.href,'https://www.presseportal.de').href:'',publishedAt:date?`${date[3]}-${date[2]}-${date[1]}`:null,place:actualPlace(text)},checkedAt)}).filter(Boolean);
 }
 async function police(){const results=await Promise.allSettled([getText(POLICE_RSS).then(t=>parseRSS(t)),getText(POLICE_LIST).then(t=>parseList(t))]);const good=results.filter(r=>r.status==='fulfilled');if(!good.length)throw Error('Polizeiquellen nicht erreichbar');const items=[...new Map(good.flatMap(r=>r.value).map(r=>[r.id,r])).values()].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt));return {items,checkedAt:new Date().toISOString(),sourceURL:POLICE_LIST,rssURL:POLICE_RSS,partial:good.length!==results.length,filter:'Nur tatsächliche Ortsdateline Verl oder bestätigter Verler Ortsteil; keine bloßen Nennungen Verler Straße oder Einwohner aus Verl bei auswärtigem Ereignis.'};}
 return {police,parseRSS,parseList};
}
