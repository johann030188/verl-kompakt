export const NEWS_REFRESH_MS=60*60*1000;
export function newestArticles(rows=[]){return [...rows].sort((a,b)=>String(b.publishedAt||'').localeCompare(String(a.publishedAt||'')));}
export async function fetchNewsFeed(base,{signal,fetcher=fetch}={}){
 const nonce=Date.now(),read=async name=>{const r=await fetcher(base+name+'.json?t='+nonce,{cache:'no-store',credentials:'omit',signal});if(!r.ok)throw Error('Nachrichtenabruf fehlgeschlagen');return r.json();};
 const [articles,digest]=await Promise.all(['articles','digest'].map(read));
 if(!Array.isArray(articles)||!Number.isFinite(Date.parse(digest?.checkedAt))||articles.some(a=>!a?.id||!a.title||!Array.isArray(a.paragraphs)||!a.paragraphs.length||!/^\d{4}-\d{2}-\d{2}$/.test(a.publishedAt))||new Set(articles.map(a=>a.id)).size!==articles.length)throw Error('Nachrichtenstand nicht lesbar');
 return {articles,checkedAt:digest.checkedAt,loadedAt:new Date().toISOString()};
}
export function mergeNewsFeed(previous,feed){
 if(Date.parse(feed.checkedAt)<(Date.parse(previous.lastDigestAt)||0))return previous;
 const ids=new Set(feed.articles.map(a=>a.id));if((previous.articles||[]).some(a=>!ids.has(a.id)))throw Error('Unvollständiger Nachrichtenstand');
 return {...previous,articles:feed.articles,lastDigestAt:feed.checkedAt};
}
// Preview and follow-up report of the same thing by the same source (e.g. a match preview and the result)
// are shown as one card: the newest report, with the earlier one linked below it. Like the
// cross-source check in news-source.mjs, but on whole words, so that e.g. A- and B-juniors stay apart.
const FOLLOW_STOP=new Set(['verl','verler','stadt','club','sportclub','januar','februar','märz','april','juni','juli','august','september','oktober','november','dezember','jahre','jahres','neuer','neues','neue','zwei','drei','gegen','nach','beim','einen','einem','eine','der','die','das','und','für','mit','von','zum','zur','den','dem','des','ist','sind','wird','werden','bis','vom','auf','aus','ein','sich','noch','auch','über','holt','holen','punkt','punkte','verliert','verlieren','gewinnt','gewinnen','spielt','spielen','spiel','heimspiel','auswärtsspiel','läuft','live','sieg','niederlage','mannschaft','termin','termine','heute','morgen','samstag','sonntag','montag','dienstag','mittwoch','donnerstag','freitag','können','weitere','weiter']);
const followStems=t=>new Set(String(t||'').toLowerCase().normalize('NFC').split(/[^a-zäöüß0-9]+/).filter(w=>w.length>=4&&!FOLLOW_STOP.has(w)));
export function followUpOf(newer,older){
 if(newer.source!==older.source||older.publishedAt>newer.publishedAt)return false;
 if((Date.parse(newer.publishedAt)-Date.parse(older.publishedAt))>4*86400000)return false;
 const x=followStems(newer.title),y=followStems(older.title);let shared=0;for(const w of x)if(y.has(w))shared++;
 return shared>=2&&shared/Math.min(x.size,y.size)>=0.5;
}
export function groupFollowUps(rows=[]){
 const taken=new Set(),out=[];
 for(const a of rows){
  if(taken.has(a.id))continue;taken.add(a.id);
  const earlier=rows.filter(b=>!taken.has(b.id)&&b.id!==a.id&&followUpOf(a,b));
  for(const b of earlier)taken.add(b.id);
  out.push(earlier.length?{...a,earlier}:a);
 }
 return out;
}
