import extras from './directory-extras.json' with {type:'json'};
import contacts from './directory-contacts.json' with {type:'json'};
import {searchScore} from './search-utils.mjs';
import {citySearchTerm,matchesSearch} from './language.mjs';

export const DIRECTORY_SECTIONS=[
 {title:'Gesundheit',groups:['Hausarztpraxen','Orthopädie','Hautarztpraxen','Augenärzte','Kinderärzte','Frauenärzte','HNO','Neurologie & Psychotherapie','Zahnärzte & Kieferorthopädie','Apotheken','Optiker','Hörakustik','Drogerie & Gesundheit','Physiotherapie','Massage']},
 {title:'Einkaufen & Genuss',groups:['Lebensmittel','Getränkemärkte','Bäckereien & Cafés','Fleischereien & Werksverkauf','Eisdielen','Restaurants','Imbisse','Kneipen & Clubs','Bekleidung','Elektro & Technik','Möbel & Wohnen','Blumen & Garten','Tier & Garten','Secondhand & Schnäppchen','Buch & Schreibwaren','Non-Food']},
 {title:'Dienstleistungen',groups:['Friseure','Banken','Versicherungen','Rechtsanwälte & Notare','Coworking','Post & Paket','Tankstellen','Autohäuser','Waschanlagen','Rad & Mobilität','Bestatter','Fotostudios','Reisebüros','Fahrschulen','Handy- & PC-Reparatur','Garten- & Landschaftsbau']},
 {title:'Freizeit & Räume',groups:['Räume & Säle mieten','Sport & Fitness','Bildung & Beratung']},
 {title:'Stadt & Service',groups:['Ämter','Bibliothek','Entsorgung']}
];
export const FOOD_GROUP='Essen & Trinken';
export const FOOD_CATEGORIES=['Restaurants','Imbisse','Kneipen & Clubs','Bäckereien & Cafés','Eisdielen','Fleischereien & Werksverkauf','Getränkemärkte','Lebensmittel'];
export const DIRECTORY_GROUPS=['Alle',FOOD_GROUP,...DIRECTORY_SECTIONS.flatMap(x=>x.groups)];
const adaptCategory=x=>x.id==='proarbeit-secondhand-verl'?'Secondhand & Schnäppchen':x.id==='besprechungsraeume-bibliothek-verl'?'Räume & Säle mieten':/apothek/i.test(x.title)?'Apotheken':x.id==='modehaus-starp'?'Bekleidung':x.category==='Einkaufen'?(/rossmann|drogerie/i.test(x.title)?'Drogerie & Gesundheit':'Lebensmittel'):x.category;
export function safeDirectoryURL(value){
 try{const u=new URL(String(value));return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}
}
export function telephoneHref(value){
 const formatted=String(value||'').trim();
 if(!/^\+?[0-9][0-9 ()/–-]{4,23}$/.test(formatted))return null;
 const n=formatted.replace(/[^+0-9]/g,'');
 return /^\+?\d{5,17}$/.test(n)?'tel:'+n:null
}
export function directoryMailOptions(value){
 const address=String(value||'').trim();
 if(!/^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(address))return null;
 const to=encodeURIComponent(address);
 return {address,app:'mailto:'+to.replace(/%40/i,'@'),gmail:'https://mail.google.com/mail/?view=cm&fs=1&to='+to,outlook:'https://outlook.live.com/mail/0/deeplink/compose?to='+to};
}
// A provider's homepage is separate from the exact URL documenting hours, contact or availability.
const CONFIRMED_HOMEPAGE_HOSTS=new Set([
 'backhaus-liening.de','buergerverein-bornholte.de','dermar.de','dreiaugenaerzte.de',
 'gelateria-laluna.de','hoerakustik-vollbach.de','moebel-beckhoff.de','wunnerswat.de',
 'www.aldi-nord.de','www.arztpraxis-schlewing.de','www.baeckerei-buesch.de','www.beckhoff-td.de',
 'www.co-medic.de','www.combi.de','www.cv-recht.de','www.dorfgemeinschaftsen.de',
 'www.elektro-beckhoff.de','www.fuerst-wenzel-apotheke.de','www.goeken-backen.de','www.haarteam.de',
 'www.haus-ohlmeyer.de','www.kleinemas.de','www.kleinemas-moden.de','www.lidl.de',
 'www.proarbeit.info','www.sb-luening.de','www.schroeder-doc.de','www.schuelerhilfe.de',
 'www.schumachers-backstube.de','www.starp.org','www.volksbank-dr.de','www.volksbankinostwestfalen.de',
 'www.xn--praxis-kleinerschkamp-mic.de','zahn-zentrum-verl.de','www.torten-pralinen-verl.de',
 'www.deutsches-haus-verl.de'
]);
const HOMEPAGES={
 'rathaus-verl':'https://www.verl.de/','buergerservice-verl':'https://www.verl.de/','standesamt-verl':'https://www.verl.de/',
 'bibliothek-verl':'https://www.bibliothek.verl.de/','besprechungsraeume-bibliothek-verl':'https://www.bibliothek.verl.de/',
 'inbalance-verl':'https://genesis-fitness.de/','rossmann-verl-westfalenweg':'https://www.rossmann.de/de/',
 'q1-bornholte':'https://www.q1.eu/de','avia-kaunitz':'https://www.avia.de/privatkunden',
 'pizzeria-bellini-verl':null,'wittkemper-verl':null,'dhl-verl-finder':null,'dhl-verl-combi':null
};
const OFFICIAL_PROVIDER_LANDING=new Set(['agentur.lvm.de','agentur.barmeniagothaer.de','pwa.prooptik.de','filialen.gerland.de','www.edeka.de','find.shell.com']);
export function directoryHomepage(item){
 if(!item||!item.id)return null;
 if(Object.hasOwn(HOMEPAGES,item.id))return HOMEPAGES[item.id];
 const exact=safeDirectoryURL(item.sourceURL);
 if(!exact)return null;
 const url=new URL(exact);
 const domain=url.hostname;
 if(OFFICIAL_PROVIDER_LANDING.has(domain))return exact; // Agency/branch landing rather than generic provider search.
 if(/^www\.verl\.de$|sportclub-verl\.de$|oeffnungszeitenbuch\.de$|sparkasse\.de$/.test(domain))return null;
 if(url.pathname==='/'&&!url.search&&!url.hash)return exact; // The already-sourced provider address is its own homepage.
 if(CONFIRMED_HOMEPAGE_HOSTS.has(domain))return url.origin+'/';
 return null;
}
// Everyday words people type for a whole branch ("Supermarkt", "Bäcker"), so entries are found without their
// own aliases. Only generic words that are true for every entry of the group; nothing about single offers.
export const CATEGORY_TERMS={
 'Lebensmittel':'Supermarkt Lebensmittelmarkt Discounter Einkaufen Getränke',
 'Getränkemärkte':'Getränkemarkt Getränke Getränkefachhandel Kisten Leergut',
 'Bäckereien & Cafés':'Bäcker Bäckerei Brötchen Brot Kuchen Café Kaffee',
 'Fleischereien & Werksverkauf':'Metzger Metzgerei Fleischerei Fleisch Wurst',
 'Eisdielen':'Eis Eiscafé Eisdiele Eissalon Gelateria',
 'Imbisse':'Imbiss Schnellimbiss Schnellrestaurant Snack',
 'Drogerie & Gesundheit':'Drogerie Drogeriemarkt',
 'Kneipen & Clubs':'Kneipe Bar Pub Club Gaststätte Ausgehen',
 'Massage':'Massage Massagepraxis',
 'Blumen & Garten':'Blumen Pflanzen Garten Gartencenter',
 'Garten- & Landschaftsbau':'Gartenbau Landschaftsbau Gärtner',
 'Fahrschulen':'Fahrschule Führerschein Fahrstunden',
 'Handy- & PC-Reparatur':'Handyreparatur Computerreparatur PC Smartphone Reparatur',
 'Apotheken':'Apotheke Medikamente Arzneimittel',
 'Hausarztpraxen':'Arzt Ärztin Hausarzt Hausärztin Allgemeinmedizin Arztpraxis',
 'Orthopädie':'Arzt Orthopäde Orthopädin',
 'Hautarztpraxen':'Arzt Hautarzt Hautärztin Dermatologie',
 'Augenärzte':'Arzt Augenarzt Augenärztin',
 'Kinderärzte':'Arzt Kinderarzt Kinderärztin Kinderheilkunde',
 'Frauenärzte':'Arzt Frauenarzt Frauenärztin Gynäkologie',
 'HNO':'Arzt HNO-Arzt Hals Nasen Ohren',
 'Neurologie & Psychotherapie':'Neurologe Neurologin Psychotherapeut Psychotherapeutin',
 'Zahnärzte & Kieferorthopädie':'Zahnarzt Zahnärztin Zahnarztpraxis Kieferorthopäde',
 'Physiotherapie':'Physiotherapeut Krankengymnastik Physio',
 'Optiker':'Optiker Brille Brillen Kontaktlinsen',
 'Hörakustik':'Hörgeräte Hörakustiker',
 'Bekleidung':'Kleidung Mode Bekleidung',
 'Elektro & Technik':'Elektronik Elektrogeräte Technik',
 'Möbel & Wohnen':'Möbel Einrichtung Wohnen',
 'Tier & Garten':'Tierbedarf Tierfutter Garten',
 'Buch & Schreibwaren':'Buchhandlung Bücher Schreibwaren',
 'Secondhand & Schnäppchen':'Second Hand gebraucht',
 'Friseure':'Friseur Frisör Friseursalon Haare Haarschnitt',
 'Banken':'Bank Bankfiliale Konto Filiale',
 'Versicherungen':'Versicherung',
 'Rechtsanwälte & Notare':'Anwalt Rechtsanwalt Notar',
 'Post & Paket':'Post Paket Paketshop Paketstelle Paketdienst Briefmarken',
 'Tankstellen':'Tankstelle Tanke tanken',
 'Autohäuser':'Autohaus Autohandel Autohändler Autokauf Gebrauchtwagen',
 'Waschanlagen':'Waschanlage Autowäsche Waschstraße Waschpark',
 'Rad & Mobilität':'Fahrrad Fahrradladen Fahrradgeschäft Fahrradwerkstatt Zweirad',
 'Bestatter':'Bestatter Bestattung Bestattungsinstitut Trauerfall',
 'Fotostudios':'Fotostudio Fotografie Fotograf Fotografin',
 'Reisebüros':'Reisebüro',
 'Sport & Fitness':'Sport Fitness Fitnessstudio'
};
// directory-links.json (daily reachability check of each source page, see refresh-directory-links.mjs):
// a hint only after the page has been gone or failing for several days, so short outages stay silent.
export const LINK_WARN_DAYS=3;
// Zeitpunkt, zu dem die tägliche Prüfung die Telefonnummer auf der offiziellen Seite gefunden hat (oder null).
export function phoneConfirmedAt(state,url,phone){
 let key=String(url||'');try{key=new URL(key).href}catch{}
 const l=state?.links?.[key]||state?.links?.[url],d=String(phone||'').replace(/\D/g,'');
 return d&&Array.isArray(l?.phones)&&l.phones.includes(d)&&Number.isFinite(Date.parse(l.phonesAt||''))?l.phonesAt:null;
}
export function linkIssue(state,url,now=new Date()){
 let key=String(url||'');try{key=new URL(key).href}catch{}
 const l=state?.links?.[key]||state?.links?.[url];
 if(!(l?.status==='gone'||l?.status==='error')||!l.failingSince)return null;
 const since=Date.parse(l.failingSince);
 if(!Number.isFinite(since)||now.getTime()-since<LINK_WARN_DAYS*86400000)return null;
 return {status:l.status,since:l.failingSince.slice(0,10)};
}
// Nachrichten: Eine gelöschte Seite (404/410) oder eine Umleitung auf die Startseite ist endgültig und wird gleich
// gezeigt; Server- oder Netzwerkfehler erst nach mehreren Tagen. Blockierte Abrufe (403/429) gelten nicht als Fehler.
export function articleLinkIssue(state,url,now=new Date()){
 let key=String(url||'');try{key=new URL(key).href}catch{}
 const l=state?.links?.[key]||state?.links?.[url];
 if(l?.status==='gone'&&Number.isFinite(Date.parse(l.failingSince||'')))return {status:'gone',since:l.failingSince.slice(0,10),landing:!!l.landing};
 return linkIssue(state,url,now);
}
const ENTRY_SEARCH_TERMS={
 'edeka-luening-suerenheide':'Elli Markt Elli-Markt Lüning Sürenheide',
 'sb-luening-verl':'SB Lüning SBLüning Lüning Kaufhaus',
 'combi-verl':'Kombi Combi Markt',
 'elektro-beckhoff-verl':'Elektrobeckhoff Elektro-Beckhoff',
 'meier-to-krax-verl':'Juwelier Goldschmiede Uhren Trauringe'
};
// Die drei Aktionen unter Name und Adresse: Anrufen, Route, Website (sonst Quelle).
const webLink=value=>{try{const u=new URL(String(value));return /^https?:$/.test(u.protocol)&&!u.username&&!u.password?u.href:null}catch{return null}};
const BRANCH_PAGE=/filial|standort|marktauswahl|geschaeftsstelle|tankstellen\/|[\/-]verl([\/.-]|$)/i;
// Website: die vom Stadtverzeichnis genannte Seite, sonst die eigene Filialseite bzw. Startseite des Betriebs.
export function websiteURL(item){
 if(item?.website)return webLink(item.website);
 const home=directoryHomepage(item);
 if(!home)return null;
 const exact=safeDirectoryURL(item.sourceURL);
 if(exact&&new URL(exact).hostname===new URL(home).hostname&&BRANCH_PAGE.test(new URL(exact).pathname))return exact;
 return home;
}
// Route nur bei eindeutigem Ziel: Straße mit Hausnummer (oder benannte Abgabestelle).
export function routeURL(item){
 const address=String(item?.address||'').trim();
 if(item?.noRoute||!address)return null;
 const numbered=/\d+\s*[a-z]?([–-]\d+\s*[a-z]?)?,\s*(\d{5}\s*)?Verl/i.test(address);
 if(!numbered&&item.category!=='Entsorgung')return null;
 return 'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(numbered?address:item.title+', '+address+', Verl');
}
// Additional categories are only assigned when the source explicitly confirms the second service.
export const hasDirectoryCategory=(item,category)=>item.category===category||item.alsoCategories?.includes(category)===true;
function contactDirectoryItem(x,links,now){
 const contact=contacts[x.id]||x.contact||null,terms=[x.category,...(x.alsoCategories||[])].map(category=>CATEGORY_TERMS[category]);
 return {...x,sourceIssue:links?linkIssue(links,x.sourceURL,now):null,aliases:[x.aliases,ENTRY_SEARCH_TERMS[x.id],...terms].filter(Boolean).join(' ')||x.aliases,contact,homepageURL:directoryHomepage(x),websiteURL:websiteURL(x),routeURL:routeURL(x),callHref:contact?.phoneConfirmed===false?null:telephoneHref(contact?.phone)};
}
export function openingDirectory(data={},restaurants={},links=null,now=new Date()){
 const entries=[...extras,...(data?.items||[]).map(x=>({...x,category:adaptCategory(x)})),...(restaurants?.items||[]).map(x=>({...x,category:'Restaurants'}))];
 // Ein Eintrag mit angekündigtem Ende („until“) verschwindet ab dem Folgetag von selbst.
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(now);
 return [...new Map(entries.filter(x=>x.title&&x.id&&safeDirectoryURL(x.sourceURL)&&(!x.until||x.until>=today)).map(x=>[x.id,contactDirectoryItem(x,links,now)])).values()];
}
export function findDirectoryPlaces(items,{group='Alle',query=''}={}){
 const raw=String(query||'').trim();
 const term=directoryTerm(raw);
 const selected=items.filter(x=>group==='Alle'||hasDirectoryCategory(x,group)||(group==='Coworking'&&x.id==='besprechungsraeume-bibliothek-verl')||(group===FOOD_GROUP&&FOOD_CATEGORIES.includes(x.category)));
 if(!raw){const order=group===FOOD_GROUP?FOOD_CATEGORIES:DIRECTORY_GROUPS;return selected.sort((a,b)=>order.indexOf(a.category)-order.indexOf(b.category)||a.title.localeCompare(b.title,'de'));}
 return selected.map(x=>({x,score:searchScore(term,x.title||'')*3+searchScore(term,[x.title,x.address,x.category,x.aliases,x.cuisine].filter(Boolean).join(' '))+(matchesSearch(raw,[x.title,x.address,x.category,x.aliases].filter(Boolean).join(' '))?10:0)})).filter(r=>r.score>0).sort((a,b)=>b.score-a.score).map(r=>r.x);
}

const RU_GROUP_SEARCH={еда:'Essen & Trinken',банки:'Banken',банк:'Banken',страхование:'Versicherungen',парикмахерские:'Friseure',парикмахерская:'Friseure',коворкинг:'Coworking',одежда:'Bekleidung',мороженое:'Eisdielen',пекарни:'Bäckereien',пекарня:'Bäckerei',шумахер:'Schumacher'};
export const directoryTerm=value=>RU_GROUP_SEARCH[String(value||'').trim().toLowerCase()]||citySearchTerm(value);
