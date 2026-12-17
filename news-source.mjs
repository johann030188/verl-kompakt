// Automatic news check (Etappe 5): new reports from official Verl sources with a reliable
// publication date. Only title, date and link are taken over – no foreign text, teaser or image
// (see README, "Regeln für die öffentliche Inhaltsfassung"). Sources without a published date
// (e.g. the SC Verl website) are deliberately not included.
import {dom,all,txt,cls,decode,slug} from './sources.mjs';
import {publicArticles} from './public-data-policy.mjs';

export const NEWS_SOURCES=[
 {id:'stadt',label:'Stadt Verl · Aktuelles',source:'Stadt Verl',url:'https://www.verl.de/aktuelles.html',prefix:'verl'},
 {id:'bibliothek',label:'Bibliothek Verl · Meldungen',source:'Bibliothek Verl',url:'https://www.bibliothek.verl.de/de/aktuelles/meldungen.php',prefix:'bibliothek'},
 {id:'tv',label:'TV Verl · Neuigkeiten',source:'TV Verl',url:'https://tv-verl.de/feed/',prefix:'tv-verl'},
];
const MAX_AGE_DAYS=30, MAX_DETAIL_FETCHES=15;
// Automatically taken reports get a stricter filter than editorial ones: no accidents, injuries,
// crimes or deaths, even inside compound words ("Verkehrsunfall").
const AUTO_SENSITIVE=/unfall|verletz|vermisst|fahndung|festnahm|durchsuch|verdächtig|missbrauch|gestorb|getötet|tödlich|leiche|polizei|einbruch|diebstahl|brandstift/i;
const iso=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')&&Number.isFinite(Date.parse(d))?d:null;
const clean=s=>decode(String(s||'')).replace(/\s+/g,' ').trim();
const https=(href,base)=>{try{const u=new URL(href,base);return u.protocol==='https:'?u.href:null}catch{return null}};

export function parseCityNewsList(html,base='https://www.verl.de/aktuelles.html'){
 const rows=all(dom(html),n=>n.tag==='a'&&cls(n,'newscard')).map(a=>({title:clean(txt(all(a,n=>cls(n,'newscard-text'))[0]||a)),url:https(a.attrs.href,base)}));
 return [...new Map(rows.filter(r=>r.title&&r.url&&/\/aktuelles\/[^/]+\.html$/.test(new URL(r.url).pathname)).map(r=>[r.url,r])).values()];
}
export function parseCityNewsDate(html){
 const t=all(dom(html),n=>n.tag==='time'&&n.attrs.itemprop==='datePublished')[0];
 return iso(t?.attrs.datetime?.slice(0,10));
}
export function parseLibraryNews(html,base='https://www.bibliothek.verl.de/de/aktuelles/meldungen.php'){
 return all(dom(html),n=>n.tag==='li'&&cls(n,'listEntry')).flatMap(li=>{
  const a=all(li,n=>n.tag==='a'&&n.attrs.href)[0];
  const date=txt(all(li,n=>cls(n,'listEntryDate'))[0]).match(/(\d{2})\.(\d{2})\.(\d{4})/);
  const title=clean(txt(all(li,n=>cls(n,'listEntryTitle'))[0]));
  const url=a&&https(a.attrs.href,base);
  const publishedAt=date&&iso(`${date[3]}-${date[2]}-${date[1]}`);
  return title&&url&&publishedAt&&/\/aktuelles\/meldungen\//.test(url)?[{title,url,publishedAt}]:[];
 });
}
export function parseRSS(xml){
 return [...String(xml).matchAll(/<item>([\s\S]*?)<\/item>/g)].flatMap(([,item])=>{
  const get=tag=>clean((item.match(new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`))||[])[1]);
  const title=get('title'),url=https(get('link')),date=new Date(get('pubDate'));
  if(!title||!url||!Number.isFinite(+date))return [];
  // Calendar day in Verl (Europe/Berlin), not UTC.
  const publishedAt=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
  return [{title,url,publishedAt}];
 });
}

const CATEGORY=[
 // A street named in an address („Hauptstraße 15“) is no traffic topic: only „Straße“ as its own word or at the start
 // of a compound (Straßensperrung) and road types (Kreisstraße) count.
 ['Verkehr',/(?<![a-zäöüß])stra(?:ß|ss)e|(?:kreis|land|bundes)stra(?:ß|ss)e|baustelle|sperr|radweg|gehweg|verkehr|\bbus|bahnhof|umleitung|kanal|asphalt|parkpl|\bk ?\d+\b|ampel|brücke/i],
 ['Familie',/kind|familie|\bkita|schul|eltern|jugend|ferien|spielenachmittag|senior|pflege|angehörig|vorlese|baby/i],
 ['Sport',/sport|turnier|\bmeister|liga|\bspiel(?:tag|e)?\b|handball|fußball|fussball|aikido|lauf\b|schwimm/i],
 ['Rathaus',/rathaus|bürger|verwaltung|\brat\b|ausschuss|gebühr|haushalt|feuerwehr|bürgermeister|wahl|satzung|bebauungsplan|stellungnahme|antrag|steuer|zähler/i],
];
export function newsCategory(title,source){
 for(const [name,re] of CATEGORY)if(re.test(title))return name;
 return source==='TV Verl'?'Sport':source==='Stadt Verl'?'Rathaus':'Stadtleben';
}

// Merge newly found rows into the existing article list. Never removes or rewrites existing articles
// (the app rejects a news state that drops articles it already knows).
const STOP=new Set(['verl','verler','kaunitz','sürenheide','bornholte','sende','stadt','club','sportclub','dezember','januar','november','jahre','jahres','neuer','neues','neue','zwei','drei','gegen','nach','beim','einen','einem','eine','der','die','das','und','für','mit','von','zum','zur','den','dem','des','ist','sind','wird','werden','bis','vom','auf','aus','ein','sich','noch','auch','über',
 'holt','holen','punkt','punkte','berät','beraten','verliert','gewinnt','spielt','spielen','spiel','heimspiel','auswärtsspiel','läuft','live','sieg','niederlage','mannschaft','termin','termine','informiert','lädt','startet','heute','morgen','samstag','sonntag','montag','dienstag','mittwoch','donnerstag','freitag','ausschuss']);
const stems=t=>new Set(clean(t).toLowerCase().normalize('NFC').split(/[^a-zäöüß0-9]+/).filter(w=>w.length>=4&&!STOP.has(w)).map(w=>w.slice(0,6)));
// Two reports about the same thing: at least two distinctive word stems in common, at most three days apart.
// mergeNews only compares reports of different sources: one source's own preview and result of a match
// are separate posts (its exact repeats are caught by URL and title).
export function sameTopic(a,b){
 if(Math.abs(Date.parse(a.publishedAt)-Date.parse(b.publishedAt))>3*86400000)return false;
 const x=stems(a.title),y=stems(b.title);let shared=0;for(const w of x)if(y.has(w))shared++;
 return shared>=2&&shared/Math.min(x.size,y.size)>=0.4;
}
// since: only reports published on or after this day are added (the day of the last successful check
// minus a margin), so older reports that an editor already covered or left out are not re-added.
export function mergeNews(existing=[],found=[],now=new Date(),since=''){
 const out=[...existing],urls=new Set(existing.map(a=>a.sourceURL?.replace(/\/$/,''))),ids=new Set(existing.map(a=>a.id));
 const titles=new Set(existing.map(a=>a.source+'|'+clean(a.title).toLowerCase()));
 const min=new Date(now.getTime()-MAX_AGE_DAYS*86400000).toISOString().slice(0,10);
 const max=new Date(now.getTime()+86400000).toISOString().slice(0,10);
 const added=[];
 for(const r of found){
  const key=r.url.replace(/\/$/,'');
  if(urls.has(key)||titles.has(r.source+'|'+r.title.toLowerCase())||!iso(r.publishedAt)||r.publishedAt<min||r.publishedAt>max||(since&&r.publishedAt<since))continue;
  if(AUTO_SENSITIVE.test(r.title)||out.some(a=>a.source!==r.source&&sameTopic(a,{title:r.title,publishedAt:r.publishedAt})))continue;
  const words=r.title.replace(/ß/g,'ss').replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/Ä/g,'Ae').replace(/Ö/g,'Oe').replace(/Ü/g,'Ue');
  let id=`${r.prefix}-${slug(words).slice(0,64).replace(/-+$/,'')}-${r.publishedAt.replace(/-/g,'')}`;for(let i=2;ids.has(id);i++)id=id.replace(/(-\d+)?$/,'-'+i);
  // publicArticles applies the public content rules (no police, no sensitive topics, link-only summary).
  const [row]=publicArticles([{id,title:r.title,category:newsCategory(r.title,r.source),source:r.source,sourceURL:r.url,publishedAt:r.publishedAt,checkedAt:now.toISOString()}]);
  urls.add(key);titles.add(r.source+'|'+r.title.toLowerCase());
  if(!row)continue;
  out.push(row);added.push(row);ids.add(id);
 }
 out.sort((a,b)=>String(b.publishedAt).localeCompare(String(a.publishedAt)));
 return {articles:out,added};
}

export async function collectNews(getText,known=new Set()){
 const results=[],statuses=[],attemptedAt=new Date().toISOString();
 for(const s of NEWS_SOURCES){
  try{
   const body=await getText(s.url);let rows;
   if(s.id==='stadt'){
    rows=[];const list=parseCityNewsList(body,s.url);if(!list.length)throw Error('Keine Meldungen auswertbar');
    let fetched=0;
    for(const r of list){if(known.has(r.url.replace(/\/$/,'')))continue;if(fetched++>=MAX_DETAIL_FETCHES)break;const publishedAt=parseCityNewsDate(await getText(r.url));if(publishedAt)rows.push({...r,publishedAt});}
   }else if(s.id==='bibliothek'){rows=parseLibraryNews(body,s.url);if(!rows.length)throw Error('Keine Meldungen auswertbar');}
   else{rows=parseRSS(body);if(!rows.length)throw Error('Feed ohne Einträge');}
   results.push(...rows.map(r=>({...r,source:s.source,prefix:s.prefix})));
   statuses.push({id:s.id,label:s.label,url:s.url,status:'ok',found:rows.length,checkedAt:attemptedAt});
  }catch(e){statuses.push({id:s.id,label:s.label,url:s.url,status:'error',error:String(e?.message||e).slice(0,160),attemptedAt});}
 }
 return {rows:results,statuses};
}
