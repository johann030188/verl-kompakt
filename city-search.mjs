export const CITY_API='https://verl.optigov.app/api/search';
export const CITY_PORTAL='https://www.verl.de/serviceportal';
export const CITY_SEARCH='https://www.verl.de/suche.html';
export const normalize=s=>String(s||'').toLocaleLowerCase('de').replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const compact=s=>normalize(s).replaceAll(' ','');
// The public app omits these benefits from the directory and all portal results.
export const excludedService=value=>/familienpass|wohngeld|mietzuschuss|lastenzuschuss/.test(compact(value))||
 /семейн[а-яё]*\s+(?:карт|паспорт|пропуск)|жилищн[а-яё]*\s+пособ|пособи[а-яё]*\s+(?:на|по оплате)\s+жиль|вохнгельд|фамилиенпас/iu.test(String(value??''));
export function publicCityTopic(row){
 if(!row||['service-6','service-75','service-80'].includes(row.id)||[row.title,row.url,row.id].some(excludedService))return false;
 try{const u=new URL(row.url);return !(['www.verl.de','verl.de'].includes(u.hostname)&&u.pathname==='/serviceportal'&&u.searchParams.get('ansicht')==='dienstleistung'&&['6','75','80'].includes(u.searchParams.get('eintrag')));}catch{return true;}
}
const aliases=[['personalausweis','perso','personal ausweis'],['kindertageseinrichtungen','kita','kindergarten'],['offener ganztag','ogs','ganztagsbetreuung'],['sperrmuellabholung','sperrmuell','sperrmuellabfuhr'],['fundbuero','fundsachen','verloren'],['maengel','maengelmelder','maengel melden'],['buergerservice','buergerbuero','buergeramt'],['terminvereinbarung','rathaustermin','termin buchen'],['hunde','hundesteuer','hund anmelden'],['abfall','muellabfuhr','muellkalender'],['reisepass','reise pass'],['buecherei','bibliothek'],['bildung und teilhabe','bildungspaket','but'],
 ['notfallnummern','notruf','notfall','notdienst','notfallnummer'],['aerztinnen und aerzte','arzt','aerzte','hausarzt','kinderarzt','facharzt'],['apotheken','apotheke'],
 ['altglas','glascontainer','altkleider','kleidercontainer','altkleidercontainer'],['ladesaeulen','ladesaeule','ladestation','e auto','elektroauto'],['flex mein oepnv','taxi','rufbus','anrufsammeltaxi'],
 ['volkshochschule','vhs'],['bestattung','beerdigung','friedhof','friedhoefe','grab'],['parkausweise','parkausweis','parken','parkplatz','behindertenparkplatz'],['gartenabfaelle','laub','gruenschnitt','rasenschnitt','strauchschnitt','baumschnitt'],['seniorenwegweiser','senioren','aelter werden','rentner'],
 ['pflege','pflegeheim','altenheim','pflegedienst','pflegeberatung'],['kraftfahrzeuge','kfz','auto anmelden','auto abmelden','kennzeichen','zulassung'],['gelbe tonne','gelber sack','gelbe saecke'],
 ['restmuelltonne','restmuell','graue tonne'],['papiertonne','blaue tonne','altpapier'],['kompost','biotonne','gruene tonne','braune tonne','biomuell'],['raeum und streupflicht','winterdienst','schnee raeumen','streupflicht'],
 ['suchtberatung','sucht','drogenberatung'],['wahlen','wahl','briefwahl'],['vereine','verein','sportverein'],['stellenangebote','jobs','stellen','ausbildung'],['eheschliessung','heiraten','trauung','standesamt'],
 ['wohnhilfen','obdachlos','wohnungslos'],['wohnsitz','ummeldung','ummelden','umzug','wohnung anmelden'],['verl fuer neubuergerinnen','neubuerger','zugezogen','umzug']];
const stop=new Set(['ich','moechte','will','wie','wo','was','ist','kann','man','den','die','das','der','ein','eine','einen','fuer','bei','zur','zum','in','und','von','mit','bitte','stadt','verl','beantragen','antrag','bekomme','bekommen','suche','suchen']);
export function serviceRows(payload){
 if(!payload?.data||!Array.isArray(payload.data.dienstleistungen))throw Error('Die Stadt-Suche liefert kein gültiges Dienstleistungsverzeichnis.');
 return payload.data.dienstleistungen.filter(r=>Number.isInteger(+r.id)&&+r.id>0&&typeof r.leistungsname==='string'&&r.leistungsname.trim()).map(r=>({id:'service-'+r.id,title:r.leistungsname.trim(),kind:'service',url:CITY_PORTAL+'?ansicht=dienstleistung&eintrag='+r.id})).filter(publicCityTopic);
}
export function cityApiURL(query){const u=new URL(CITY_API);u.searchParams.set('verwaltungId','1');u.searchParams.set('query',query.trim().slice(0,160));return u.href;}
export function officialSearchURL(query){const u=new URL(CITY_SEARCH);u.searchParams.set('tx_solr[q]',query.trim().slice(0,160));return u.href;}
function nearly(a,b){if(a===b)return true;if(a.length<5||Math.abs(a.length-b.length)>1)return false;let i=0,j=0,errors=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue;}if(++errors>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++;}}return errors+(i<a.length||j<b.length?1:0)<=1;}
export function rankTopics(query,topics,limit=30){
 if(excludedService(query))return [];
 const q=normalize(query),tokens=q.split(' ').filter(t=>t.length>1&&!stop.has(t));if(!q||!tokens.length)return [];
 const alternatives=aliases.filter(g=>g.some(s=>compact(q).includes(compact(s)))).flat();
 const scored=topics.filter(publicCityTopic).map(row=>{const title=normalize(row.title),joined=compact(row.title),extra=aliases.filter(g=>g.some(s=>(' '+title+' ').includes(' '+normalize(s)+' '))).flat().join(' '),hay=title+' '+extra,words=hay.split(' ');let score=0;
 // Short tokens such as "sc" or "vhs" must start a word, otherwise "SC Verl" would match "Eheschließung".
 const has=t=>t.length<3?words.includes(t):t.length<4?words.some(w=>w.startsWith(t)):hay.includes(t);
 if(joined===compact(q))score=1000;else if(title===q)score=950;else if((' '+title).includes(' '+q))score=700;else if(alternatives.some(s=>joined===compact(s)))score=600;else if(title.includes(q))score=400;else if(tokens.every(has))score=350;else if(tokens.every(t=>hay.split(' ').some(w=>nearly(t,w))))score=120;else if(row.apiMatch)score=50;
 if(score&&row.kind==='service')score+=10;return {...row,score};}).filter(r=>r.score>0).sort((a,b)=>b.score-a.score||a.title.localeCompare(b.title,'de'));
 const seen=new Set();return scored.filter(r=>{const key=compact(r.title);if(seen.has(key))return false;seen.add(key);return true;}).slice(0,limit);
}
