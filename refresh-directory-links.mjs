// Tägliche Erreichbarkeitsprüfung der Quellenseiten im Orte-Verzeichnis; schreibt directory-links.json.
// Läuft im stündlichen Ablauf mit, fragt die Anbieter aber höchstens etwa einmal täglich an.
import fs from 'node:fs';
import {directoryLinkURLs,checkLink,nextLinkState,shouldRecheck} from './directory-links-source.mjs';
const file=new URL('./directory-links.json',import.meta.url);
const read=u=>JSON.parse(fs.readFileSync(u,'utf8'));
const previous=fs.existsSync(file)?read(file):{};
const now=new Date();
if(!shouldRecheck(previous,now)){console.log('Quellenlinks zuletzt geprüft '+previous.checkedAt+' – nichts zu tun.');process.exit(0);}
// Notdienste & Hilfe: Links zu Notaufnahmen und offiziellen Notfallseiten werden mitgeprüft.
const help=read(new URL('./family-guide.json',import.meta.url)).help||[];
// Verl von A bis Z: alle Links der Einträge.
const abc=(read(new URL('./verl-abc.json',import.meta.url)).items||[]).flatMap(x=>(x.links||[]).map(l=>({sourceURL:l.url})));
const urls=directoryLinkURLs([...read(new URL('./development/directory-extras.json',import.meta.url)),...help,...abc],read(new URL('./restaurants.json',import.meta.url)));
const results={};
// Höchstens acht Anfragen gleichzeitig; fast alle Quellen liegen auf verschiedenen Servern.
for(let i=0;i<urls.length;i+=8)await Promise.all(urls.slice(i,i+8).map(async url=>{results[url]=await checkLink(url)}));
const state=nextLinkState(previous,results,now);
fs.writeFileSync(file,JSON.stringify(state,null,1)+'\n');
const counts={};for(const r of Object.values(results))counts[r.status]=(counts[r.status]||0)+1;
console.log(JSON.stringify({checked:urls.length,counts,problems:Object.entries(state.links).filter(([,l])=>l.failingSince).map(([u,l])=>`${l.status} ${l.code||''} ${u} seit ${l.failingSince}`)},null,1));
