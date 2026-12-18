// Tägliche Erreichbarkeitsprüfung der Quellenseiten (Orte-Verzeichnis, Notdienste, Verl A–Z, Verl früher, Nachrichten); schreibt directory-links.json.
// Läuft im stündlichen Ablauf mit, fragt die Anbieter aber höchstens etwa einmal täglich an.
import fs from 'node:fs';
import {directoryLinkURLs,checkLink,checkPhones,nextLinkState,shouldRecheck} from './directory-links-source.mjs';
const file=new URL('./directory-links.json',import.meta.url);
const read=u=>JSON.parse(fs.readFileSync(u,'utf8'));
const previous=fs.existsSync(file)?read(file):{};
const now=new Date();
if(!shouldRecheck(previous,now)){console.log('Quellenlinks zuletzt geprüft '+previous.checkedAt+' – nichts zu tun.');process.exit(0);}
// Notdienste & Hilfe: Links zu Notaufnahmen und offiziellen Notfallseiten werden mitgeprüft.
const help=read(new URL('./family-guide.json',import.meta.url)).help||[];
// Verl von A bis Z: alle Links der Einträge.
const abc=(read(new URL('./verl-abc.json',import.meta.url)).items||[]).flatMap(x=>(x.links||[]).map(l=>({sourceURL:l.url})));
// Verl früher: Stadtchronik, Stadtrundgang, Stadtarchiv, Archivportal und digitalisierte Zeitung.
const history=(read(new URL('./development/history-guide.json',import.meta.url)).links||[]).map(l=>({sourceURL:l.url}));
// Nachrichten und Archiv: Ist die Originalmeldung noch online? (Gelöschte Seiten zeigt die App als nicht mehr abrufbar.)
const news=read(new URL('./articles.json',import.meta.url)).map(a=>({sourceURL:a.sourceURL}));
const urls=directoryLinkURLs([...read(new URL('./development/directory-extras.json',import.meta.url)),...help,...abc,...history,...news],read(new URL('./restaurants.json',import.meta.url)));
const results={};
// Höchstens acht Anfragen gleichzeitig; fast alle Quellen liegen auf verschiedenen Servern.
for(let i=0;i<urls.length;i+=8)await Promise.all(urls.slice(i,i+8).map(async url=>{results[url]=await checkLink(url)}));
// Notdienste: zusätzlich prüfen, ob die Telefonnummern noch auf der jeweiligen offiziellen Seite stehen.
const phonesByURL={};for(const x of help){if(typeof x.phone!=='string')continue;try{const u=new URL(x.sourceURL).href;(phonesByURL[u]||=[]).push(x.phone)}catch{}}
for(const [url,phones] of Object.entries(phonesByURL))if(results[url]&&results[url].status!=='gone'){const found=await checkPhones(url,phones);if(found)results[url].phones=found;}
const state=nextLinkState(previous,results,now);
fs.writeFileSync(file,JSON.stringify(state,null,1)+'\n');
const counts={};for(const r of Object.values(results))counts[r.status]=(counts[r.status]||0)+1;
console.log(JSON.stringify({checked:urls.length,counts,problems:Object.entries(state.links).filter(([,l])=>l.failingSince).map(([u,l])=>`${l.status} ${l.code||''} ${u} seit ${l.failingSince}`)},null,1));
