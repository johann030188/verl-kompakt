// Stündlicher Nachrichtenabruf: neue Meldungen offizieller Verler Quellen (Titel, Datum, Link).
// Ergänzt articles.json, entfernt nie bestehende Beiträge und setzt digest.json auf den Prüfzeitpunkt.
import fs from 'node:fs';
import {getText} from './sources.mjs';
import {collectNews,mergeNews} from './news-source.mjs';
const file=new URL('./articles.json',import.meta.url),digestFile=new URL('./digest.json',import.meta.url);
const existing=JSON.parse(fs.readFileSync(file,'utf8'));
const known=new Set(existing.map(a=>String(a.sourceURL||'').replace(/\/$/,'')));
const now=new Date();
const {rows,statuses}=await collectNews(getText,known);
const old=JSON.parse(fs.readFileSync(digestFile,'utf8'));
const last=Date.parse(old.checkedAt);
const since=Number.isFinite(last)?new Date(last-2*86400000).toISOString().slice(0,10):'';
const {articles,added}=mergeNews(existing,rows,now,since);
if(added.length)fs.writeFileSync(file,JSON.stringify(articles,null,2)+'\n');
const ok=statuses.some(s=>s.status==='ok');
// Prüfzeitpunkt nur bei mindestens einer erreichbaren Quelle vorrücken; Fehler behalten den letzten Erfolg.
const sources=statuses.map(s=>s.status==='ok'?s:{...s,checkedAt:old.sources?.find(x=>x.id===s.id)?.checkedAt});
fs.writeFileSync(digestFile,JSON.stringify({checkedAt:ok?now.toISOString():old.checkedAt,automatic:true,sources},null,2)+'\n');
console.log(JSON.stringify({added:added.map(a=>`${a.publishedAt} ${a.source}: ${a.title}`),sources:statuses.map(s=>`${s.id}:${s.status}${s.error?' '+s.error:''}`)},null,1));
