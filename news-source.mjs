// Automatic news check (Etappe 5, erweitert in Etappe 8f): new reports from Verl sources with a reliable
// publication date. Only title, date and link are taken over – no foreign text, teaser or image
// (see README, "Regeln für die öffentliche Inhaltsfassung").
// Etappe 8f: Die Glocke (Verl feed of the publisher), Radio Gütersloh (only reports that name Verl or a Verl
// district in the title) and the SC Verl website (teasers with date) are checked as well.
import {dom,all,txt,cls,decode,slug} from './sources.mjs';
import {publicArticles} from './public-data-policy.mjs';

export const NEWS_SOURCES=[
 {id:'stadt',label:'Stadt Verl · Aktuelles',source:'Stadt Verl',url:'https://www.verl.de/aktuelles.html',prefix:'verl'},
 {id:'bibliothek',label:'Bibliothek Verl · Meldungen',source:'Bibliothek Verl',url:'https://www.bibliothek.verl.de/de/aktuelles/meldungen.php',prefix:'bibliothek'},
 {id:'tv',label:'TV Verl · Neuigkeiten',source:'TV Verl',url:'https://tv-verl.de/feed/',prefix:'tv-verl'},
 {id:'glocke',label:'Die Glocke · Lokalteil Verl (RSS)',source:'Die Glocke',url:'https://www.die-glocke.de/rss/verl',prefix:'glocke'},
 {id:'radio',label:'Radio Gütersloh · Nachrichten mit Verl-Bezug',source:'Radio Gütersloh',url:'https://www.radioguetersloh.de/nachrichten/kreis-guetersloh',prefix:'radio-gt'},
 {id:'scverl',label:'SC Verl · Aktuelles',source:'SC Verl',url:'https://www.sportclub-verl.de/',prefix:'sc-verl'},
];
const MAX_AGE_DAYS=30, MAX_DETAIL_FETCHES=15;
// Automatically taken reports get a stricter filter than editorial ones: no accidents, injuries,
// crimes or deaths, even inside compound words ("Verkehrsunfall").
const AUTO_SENSITIVE=/unfall|verletz|vermisst|fahndung|festnahm|durchsuch|verdächtig|missbrauch|gestorb|getötet|tödlich|leiche|polizei|einbruch|einbrech|einbrüch|diebstahl|dieb\b|diebe\b|brandstift|\bbrand\b|großbrand|überfall|\braub|räuber|betrug|betrüg|gewalttat|messer|angeklagt|verurteil|staatsanwalt|gestoppt/i;
// No personal data of private persons in the public repository: a report whose title names a person (a common
// first name as its own word) is not taken over automatically. Saints in place names (St. Georg, Sankt Elisabeth)
// do not count. Editors can still add such a report by hand with an own, neutral summary.
const FIRST_NAMES=new Set(('Alexander Andreas Anton Armin Arne Axel Benedikt Benjamin Bernd Bernhard Björn Bruno Carsten Christian Christoph Claus Daniel David Dennis Detlef Dieter Dirk Dominik Edgar Elias Emil Erik Erwin Fabian Felix Finn Florian Frank Franz Friedrich Fritz Georg Gerd Gerhard Günter Günther Hans Harald Heiko Heinrich Heinz Helmut Henrik Herbert Holger Horst Hubert Ingo Jakob Jan Jannik Jens Jochen Johann Johannes Jonas Jonathan Jörg Josef Julian Jürgen Kai Karl Karsten Kevin Klaus Konrad Kurt Lars Leon Leonard Lukas Luca Luis Lutz Malte Manfred Marc Marcel Marco Marcus Mario Markus Martin Mathias Matthias Max Maximilian Michael Mike Moritz Nico Niklas Niko Nils Noah Norbert Olaf Oliver Oskar Patrick Paul Peter Philipp Rainer Ralf Ralph Reinhard Reinhold René Richard Robert Robin Roland Rolf Rudolf Rüdiger Sascha Sebastian Simon Stefan Steffen Stephan Sven Thomas Thorsten Tim Timo Tobias Tom Torsten Udo Ulrich Uwe Volker Walter Werner Wilhelm Wolfgang Yannick '+
 'Alina Andrea Angelika Anja Anke Anna Anne Annette Antje Barbara Bärbel Beate Bettina Bianca Birgit Brigitte Carina Carmen Carola Charlotte Christa Christiane Christina Christine Claudia Cornelia Dagmar Daniela Doris Dorothea Elena Elisabeth Elke Ella Emilia Emily Emma Erika Eva Franziska Frieda Gabriele Gisela Greta Gudrun Hanna Hannah Heike Helga Helene Hildegard Ilse Inge Ingrid Iris Jana Janina Jasmin Jennifer Jessica Johanna Julia Juliane Jutta Karin Katharina Kathrin Katja Kerstin Klara Kristina Laura Lea Lena Leonie Linda Lisa Luisa Maike Manuela Mareike Maren Margarete Maria Marie Marina Marion Marlene Martina Melanie Mia Michaela Miriam Monika Nadine Natalie Nicole Nina Paula Petra Renate Rita Ruth Sabine Sabrina Sandra Sara Sarah Silke Simone Sofia Sonja Sophie Stefanie Stephanie Susanne Svenja Tanja Tatjana Theresa Ulrike Ursula Ute Vanessa Vera Verena Viktoria Waltraud Yvonne Alfons Alois Bernd-Josef Burkhard Clemens Eberhard Egon Ewald Ferdinand Franz-Josef Gottfried Gregor Gustav Heribert Hermann Hubertus Joachim Josef Karl-Heinz Lothar Ludger Ludwig Matthäus Norbert Otto Reiner Siegfried Theo Theodor Ulf Viktor Wilfried Willi Willy Winfried Achim Adrian Andre André Artur Benno Bodo Carl Christof Damian Elmar Ernst-August Gerald Gernot Guido Hartmut Hendrik Ivo Jannis Joel Johan Jonah Kilian Klemens Knut Leo Linus Lorenz Ludger Marius Mats Mattis Melvin Milan Nick Noel Ole Pascal Piet Raphael Rene Ruben Samuel Silas Thilo Till Valentin Vincent Wolf Yusuf Ali Mehmet Ahmet Mustafa Emre Murat Hasan Ibrahim Mohammed Ivan Igor Sergej Dmitri Andrej Alexej Wladimir Viktor Jurij Pawel Piotr Tomasz Agnes Alexandra Amelie Angela Anneliese Annika Astrid Bernadette Brunhilde Carla Charlotte Christel Clara Dana Diane Edith Elfriede Elisa Elsa Emine Erna Esther Fatma Gerda Gertrud Gisela Hanne Hannelore Hedwig Heidi Heidrun Henriette Herta Hertha Hildegard Ida Irene Irmgard Isabel Isabell Jacqueline Jule Karla Karoline Katrin Klaudia Lara Leni Liesel Lieselotte Lilli Lilly Lotte Luise Lydia Magdalena Mareen Margret Margot Marianne Marita Marlies Martha Mathilde Mechthild Natalia Nele Olga Ottilie Pia Regina Roswitha Rosemarie Sabina Selma Sigrid Silvia Svetlana Thea Tina Trude Valentina Waltraut Wiebke Wilma Ayse Elif Zeynep Irina Natascha Olga Ludmila Swetlana Jelena Anastasia Ekaterina').split(' ').flatMap(n=>n.split('-')));
// A role or address followed by a capitalised word names a person as well („Zahnarzt Hennig“, „Familie Meier“).
const ROLE_BEFORE_NAME=/(?<!\p{L})(?:Herr|Frau|Familie|Ehepaar|Geschwister|Arzt|Ärztin|Zahnarzt|Zahnärztin|Zahntechniker|Zahntechnikerin|Tierarzt|Tierärztin|Apotheker|Apothekerin|Bäcker|Bäckermeister|Metzger|Fleischer|Friseur|Friseurin|Inhaber|Inhaberin|Wirt|Wirtin|Gastwirt|Pfarrer|Pastor|Pastorin|Kaplan|Diakon|Lehrer|Lehrerin|Schulleiter|Schulleiterin|Rektor|Rektorin|Trainer|Trainerin|Kapitän|Torwart|Torhüter|Stürmer|Verteidiger|Spieler|Spielerin|Sänger|Sängerin|Musiker|Musikerin|Künstler|Künstlerin|Autor|Autorin|Fotograf|Fotografin|Unternehmer|Unternehmerin|Jubilar|Jubilarin|Seniorchef|Seniorchefin|Chef|Chefin|Kämmerer|Kämmerin|Ortsvorsteher|Ortsvorsteherin|Bürgermeister|Bürgermeisterin|Landrat|Landrätin|Ratsherr|Ratsfrau|Vorsitzender|Vorsitzende)\s+(?!(?:der|die|das|des|dem|den|aus|in|im|von|vom|und|für|mit|bei|beim|zum|zur|Verl|Verler|Kaunitz|Sürenheide|Bornholte)(?!\p{L}))\p{Lu}\p{Ll}+/u;
export function namesPerson(title=''){
 const t=clean(title);
 if(ROLE_BEFORE_NAME.test(t))return true;
 return [...t.matchAll(/\p{L}+/gu)].some(m=>FIRST_NAMES.has(m[0])&&!/(?:^|\s)(?:St\.|Sankt)\s*$/.test(t.slice(0,m.index)));
}
// Radio Gütersloh reports on the whole district: only titles that name Verl or one of its districts count.
export const VERL_PLACE=/(?<!\p{L})(?:verl(?:er|erin|erinnen|ern|s)?|kaunitz(?:er)?|sürenheide|bornholte|österwiehe|oesterwiehe)(?!\p{L})/iu;
const iso=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')&&Number.isFinite(Date.parse(d))?d:null;
const clean=s=>decode(String(s||'')).replace(/\s+/g,' ').trim();
const https=(href,base)=>{try{const u=new URL(href,base);return u.protocol==='https:'?u.href:null}catch{return null}};

export function parseCityNewsList(html,base='https://www.verl.de/aktuelles.html'){
 const root=dom(html);
 const rows=all(root,n=>n.tag==='a'&&cls(n,'newscard')).map(a=>({title:clean(txt(all(a,n=>cls(n,'newscard-text'))[0]||a)),url:https(a.attrs.href,base)}));
 // Some city reports appear only as text teasers below the carousel.
 for(const box of all(root,n=>cls(n,'teasertext-item')))for(const head of all(box,n=>n.tag==='h4'))for(const a of all(head,n=>n.tag==='a'))rows.push({title:clean(txt(a)),url:https(a.attrs.href,base)});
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

// Radio Gütersloh, news list of the district: <time itemprop="datePublished" datetime="YYYY-MM-DD"> and headline.
export function parseRadioNews(html,base='https://www.radioguetersloh.de/nachrichten/kreis-guetersloh'){
 const rows=all(dom(html),n=>n.tag==='div'&&cls(n,'article')).flatMap(div=>{
  const time=all(div,n=>n.tag==='time'&&n.attrs.itemprop==='datePublished')[0];
  const head=all(div,n=>n.attrs?.itemprop==='headline')[0];
  const a=all(div,n=>n.tag==='a'&&n.attrs.itemprop==='url')[0]||all(div,n=>n.tag==='a'&&n.attrs.href)[0];
  const title=clean(txt(head)),url=a&&https(a.attrs.href,base),publishedAt=iso(time?.attrs.datetime?.slice(0,10));
  return title&&url&&publishedAt&&new URL(url).host===new URL(base).host&&/\/nachrichten\//.test(new URL(url).pathname)?[{title,url,publishedAt}]:[];
 });
 return [...new Map(rows.map(r=>[r.url,r])).values()];
}
// SC Verl website: teasers „Artikel vom 20.12.2026“ with their title. Match facts (only a hashtag as title) are left
// out; the next matches are shown in the SC Verl section anyway.
export function parseClubNews(html,base='https://www.sportclub-verl.de/'){
 const rows=all(dom(html),n=>n.tag==='a'&&cls(n,'article-teaser')).flatMap(a=>{
  const title=clean(txt(all(a,n=>cls(n,'article-teaser-title'))[0]));
  const date=(txt(all(a,n=>cls(n,'teaser-type-date'))[0])||a.attrs['aria-label']||'').match(/vom (\d{2})\.(\d{2})\.(\d{4})/);
  const url=https(a.attrs.href,base),publishedAt=date&&iso(`${date[3]}-${date[2]}-${date[1]}`);
  if(!title||!url||!publishedAt||/^matchfacts\b/i.test(title)||new URL(url).host!==new URL(base).host||!/^\/(?:artikel|spielbericht|vorbericht)\/\d+\//.test(new URL(url).pathname))return [];
  return [{title,url,publishedAt}];
 });
 return [...new Map(rows.map(r=>[r.url,r])).values()];
}

const CATEGORY=[
 // A street named in an address („Hauptstraße 15“, „an der Gütersloher Straße“) is no traffic topic: only „Straße“ as
 // its own word or at the start of a compound (Straßensperrung) and road types (Kreisstraße) count.
 ['Verkehr',/(?<![a-zäöüß])(?<!\p{Lu}\p{Ll}+er )stra(?:ß|ss)e|(?:kreis|land|bundes)stra(?:ß|ss)e|baustelle|sperr|radweg|gehweg|querung|verkehr|\bbus|bahnhof|umleitung|kanal|asphalt|parkpl|\bk ?\d+\b|ampel|brücke/iu],
 ['Familie',/kind|familie|\bkita|schul|eltern|jugend|ferien|spielenachmittag|senior|pflege|angehörig|vorlese|baby/i],
 ['Sport',/sport|sc verl|abstieg|aufstieg|tabelle|turnier|\bmeister|liga|\bspiel(?:tag|e)?\b|handball|fußball|fussball|aikido|lauf\b|schwimm/i],
 ['Rathaus',/rathaus|bürger|verwaltung|\brat\b|ausschuss|gebühr|haushalt|feuerwehr|bürgermeister|wahl|satzung|bebauungsplan|stellungnahme|antrag|steuer|zähler/i],
];
export function newsCategory(title,source){
 for(const [name,re] of CATEGORY)if(re.test(title))return name;
 return source==='TV Verl'||source==='SC Verl'?'Sport':source==='Stadt Verl'?'Rathaus':'Stadtleben';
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
  if(AUTO_SENSITIVE.test(r.title)||namesPerson(r.title)||out.some(a=>a.source!==r.source&&sameTopic(a,{title:r.title,publishedAt:r.publishedAt})))continue;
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

// First day from which a source's reports are taken over: its last successful check minus two days, so reports that
// an editor already covered or left out do not come back. A newly added source starts with the last seven days.
export function sourceSince(digest,id,now=new Date()){
 const at=Date.parse(digest?.sources?.find(x=>x.id===id)?.checkedAt||'');
 return new Date(Number.isFinite(at)?at-2*86400000:now.getTime()-7*86400000).toISOString().slice(0,10);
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
   else if(s.id==='radio'){const list=parseRadioNews(body,s.url);if(!list.length)throw Error('Keine Meldungen auswertbar');rows=list.filter(r=>VERL_PLACE.test(r.title));}
   else if(s.id==='scverl'){rows=parseClubNews(body,s.url);if(!rows.length)throw Error('Keine Meldungen auswertbar');}
   else{rows=parseRSS(body);if(!rows.length)throw Error('Feed ohne Einträge');}
   // Only links on the source's own site (no redirects to other providers).
   rows=rows.filter(r=>new URL(r.url).host===new URL(s.url).host);
   results.push(...rows.map(r=>({...r,source:s.source,prefix:s.prefix,sourceId:s.id})));
   statuses.push({id:s.id,label:s.label,url:s.url,status:'ok',found:rows.length,checkedAt:attemptedAt});
  }catch(e){statuses.push({id:s.id,label:s.label,url:s.url,status:'error',error:String(e?.message||e).slice(0,160),attemptedAt});}
 }
 return {rows:results,statuses};
}
