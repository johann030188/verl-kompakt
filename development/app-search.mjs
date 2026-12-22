import {PLAYGROUNDS,playgroundTitle} from './playgrounds.mjs';
import {searchNormal,searchScore} from './search-utils.mjs';
import {canonicalSearch,searchPriority} from './search-intents.mjs';
import {excludedService} from './city-search.mjs';
import {openingDirectory,directoryTerm} from './opening-directory.mjs';
import {LIBRARY} from './discovery.mjs';
import {combinedEvents} from './event-catalog.mjs';
import {matchesSearch,citySearchTerm} from './language.mjs';
import {relevantToAudience} from './local-guide-utils.mjs';
const clean=s=>String(s||'').toLocaleLowerCase('de').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss');
export function appSearchRecords(data={},today=''){
 const out=[];const add=(kind,section,x,description='',aliases='')=>{if(!x.title||excludedService([x.title,description,x.url,x.sourceURL,aliases].join(' '))||!relevantToAudience(x))return;out.push({key:kind+':'+(x.id||x.title),kind,section,id:x.id,title:x.title,date:x.date,description,url:x.url||x.sourceURL||'',aliases,article:kind==='Nachrichten'});};
 for(const x of data.articles||[])add('Nachrichten','today',x,x.summary);
 // The feed contains only short-lived, neutral labels and official original links.
 for(const x of data.police?.items||[]){
  const link=x.sourceURL;
  if(!/^https:\/\/www\.presseportal\.de\/blaulicht\/pm\/23127\/\d+$/.test(link||''))continue;
  const aliases=x.title==='Firmeneinbruch in Verl'?'Einbruch Betrieb Firma Firmeneinbruch':'';
  add('Polizeimeldung','services',x,'Offizielle Polizeimitteilung','Polizei '+aliases);
 }
 for(const x of openingDirectory(data.openingHours,data.restaurants)){const rooms=x.category==='Räume & Säle mieten', food=x.category==='Restaurants';add(rooms?'Räume mieten':food?'Restaurants':'Öffnungszeiten',rooms?'rooms':food?'restaurants':'openings',x,[x.cuisine,x.address].filter(Boolean).join(' · '),'Öffnungszeiten geöffnet wann '+(x.category||'')+' '+(x.aliases||'')+' '+(food?'Restaurant Essen Speisekarte Lieferung Lieferdienst Abholung ':'')+(x.title.includes('Marienstraße')?'Abfallhof Müllhof Gartenabfälle Laub':'')+(x.title.includes('Wertstoffhof')?' Abfallhof Müllhof Recycling Sperrmüll':''));}
 for(const x of combinedEvents(data))if(!today||x.date>=today)add('Veranstaltungen','events',x,[x.date,x.time,x.location].filter(Boolean).join(' · '),'Termine '+(x.provider||'')+' '+(x.ageLabel||'')+' '+(x.description||''));
 for(const x of data.eventTips?.items||[])if(!x.validUntil||!today||x.validUntil>=today)add('Veranstaltungen','events',x,x.description,'besondere Termine');
 for(const x of data.droste?.offers||[])add('Kinderangebote','family',x,[x.ageLabel,x.category].filter(Boolean).join(' · '),'Droste Haus Kurse Kinder Familie');
 for(const group of [data.tvSports,data.tvCourses])for(const x of group?.offers||[])add('Kinderangebote','family',x,[x.ageLabel,x.category].filter(Boolean).join(' · '),'TV Verl Sport Kinder Familie');
 for(const [i,x] of (data.poolCourses?.courses||[]).entries())add('Schwimmkurse','pools',{...x,id:x.id||'pool-course-'+i,title:x.name||x.title},'Offizielle Schwimm- und Aquakurse.','Schwimmen Schwimmkurs Kurs Hallenbad Freibad Aqua');
 add('Suchbereich','playgrounds',{id:'playgrounds',title:'Spielplätze'},'Öffentliche Spielplätze in Verl nach Ortsteil','Spielplatz Spielplätze spielen Kinder Familie Spielpunkt');
 for(const x of PLAYGROUNDS)add('Spielplätze','playgrounds',{id:x.id,title:playgroundTitle(x)},x.address,['Spielplatz Spielplätze',x.features.join(' '),x.district,x.address,x.note||''].join(' '));
 for(const x of data.familyGuide?.outings||[])add('Ausflüge','outings',x,x.description,['Ausflug Ausflugsziel Spielplatz Freizeit Familie',x.setting,x.location,x.regional===true?'Ausflugsziele rund um Verl':''].filter(Boolean).join(' '));
 for(const x of data.verlAbc?.items||[])add('Verl A–Z','abc',x,x.description,(x.keywords||'')+' '+(x.group||''));
 for(const x of data.citySearch?.topics||[])if(x.title==='Sperrmüllabholung'&&x.url==='https://www.verl.de/serviceportal?ansicht=dienstleistung&eintrag=72')add('Offizieller Link','services',{id:'sperrmuell-anmeldung',title:'Sperrmüll anmelden',url:x.url},'Anmeldung und Bedingungen bei der Stadt Verl.','Sperrmüll Sperrmuell Abholung anmelden Anmeldung');
 for(const x of data.familyGuide?.help||[])add('Hilfe','help',x,x.description,'Notdienst Bereitschaft Hilfe Notfall '+(x.keywords||''));
 add('Verkehr','mobility',{id:'mobility',title:'Bus & Verkehr'},'Busabfahrten, Fahrpläne und Umleitungen in Verl.','Bus Haltestelle Abfahrt S18 Verkehr');
 add('Öffnungszeiten','openings',{id:'hours-directory',title:'Orte & Öffnungszeiten in Verl'},'Rathaus, Bibliothek, Geschäfte, Bäckereien und Restaurants.','Öffnungszeiten Ladenöffnungszeiten Geschäft Laden');
 add('Räume mieten','rooms',{id:'rooms-directory',title:'Räume & Säle mieten'},'Säle, Veranstaltungsräume und Besprechungsräume in Verl.','Raum mieten Saal mieten Party Feier Hochzeit Geburtstag Mieträume Vereinsheim');
 add('Kinderangebote','family',{id:'droste-house',title:'Droste-Haus'},'Kinderangebote und Kurse im Droste-Haus.','Drostehaus Droste Haus Kinder Familie');
 add('Abfall','waste',{id:'waste',title:'Dein Abfallkalender'},'Straße, Tonnen und nächste Abholtermine.','Müll Müllabfuhr Restmüll Bio Kompost Papier Gelbe Tonne Bahnhofstraße');
 add('Offizieller Link','services',{id:'library',title:'Bibliothek Verl',url:LIBRARY.home},'Website, Öffnungszeiten und Angebote','Bibliothek Bücherei Stadtbücherei');
 add('Offizieller Link','services',{id:'library-catalog',title:'Bibliothekskatalog',url:LIBRARY.catalog},'Direkt im Bibliotheksbestand suchen','Bibliothek Katalog Bücherei OPAC Buch Medien');
 add('Suchbereich','market',{id:'library-lending',title:'Bibliothek der Dinge'},'Mit Bibliotheksausweis Spiele und Geräte ausleihen','Bibliothek leihen ausleihen Werkzeug Spiele Geräte VERLeihbar Bibliotheksausweis');
 add('Suchbereich','market',{id:'bookshelves',title:'Offene Bücherschränke'},'Bücher kostenlos mitnehmen oder hineinstellen, ohne Ausweis','Bücherschrank Bücherschränke Bücher Lesestoff Bühlbusch Eichendorffstraße Bergstraße Montessoriweg Thaddäusstraße Kaunitz Sürenheide Bornholte');
 add('Suchbereich','market',{id:'finding',title:'Finden & Teilen'},'Bibliothek der Dinge und offene Bücherschränke in Verl','leihen teilen tauschen verschenken kostenlos gratis');
 add('Suchbereich','market',{id:'secondhand',title:'Gebrauchtwarenkaufhaus'},'Gut erhaltene Dinge abgeben oder abholen lassen','Gebrauchtwaren gebraucht Secondhand spenden Möbel Wertstoffhof Wertstoffmobil verschenken');
 add('Suchbereich','rathaus',{id:'rathaus',title:'Rathaus'},'Häufige Anliegen mit Links zur Stadt.','Rathaus Bürgerservice Ausweis Ummelden Führerschein Urkunde Standesamt Amt Antrag');
 add('Suchbereich','saved-events',{id:'saved-events',title:'Gemerkte Veranstaltungen'},'Deine Termine und Kalenderexport.','Merkliste merken Termine Kalender');
 // Stable entry for FLY: the program has no dated events during breaks, the area itself is always reachable.
 add('Suchbereich','events',{id:'fly-program',title:'FLY Verl'},'Donnerstagstreff und Ausflüge für Kinder und Jugendliche.','FLY Fly Jugendtreff Donnerstag Ausflug Kinder Jugendliche');
 add('Suchbereich','sc',{id:'sc',title:'SC Verl'},'Tabelle, Spielplan und Ticketshop.','Fußball Sportclub Tickets');
 add('Suchbereich','pools',{id:'pools',title:'Hallenbad & Freibad'},'Badezeiten, Kurse und Kartengültigkeit.','Schwimmen Schwimmbad Freibadkarte');
 // Verl früher: Stadtgeschichte, Stadtarchiv und Stadtrundgang (getrennt vom Nachrichtenarchiv).
 add('Suchbereich','history',{id:'history',title:'Stadtgeschichte & Archiv'},'Stationen der Stadtgeschichte, Stadtarchiv, historischer Stadtrundgang und alte Zeitungen.','Verl früher Stadtarchiv Archiv Archivportal Findbuch Stadtgeschichte Geschichte Chronik Stadtchronik historisch Historischer Stadtrundgang Rundgang Heimatgeschichte Familienforschung Ahnenforschung alte Zeitungen Glocke');
 return out;
}
export function searchApp(query,data,today){
 const q=String(query||'').trim();if(q.length<2||excludedService(q))return [];
 // The visible shortcut's label is also a search intent, even when no event title contains it.
 const todayQuery=!!today&&/^(?:(?:termine|veranstaltungen|events) heute(?: in verl)?|was ist heute(?: in verl)? los)$/.test(searchNormal(q));
 const term=directoryTerm(canonicalSearch(q));const intent=clean(term).trim().replace(/[^a-z]/g,'');const primary=['mull','abfall','mullabfuhr','abfallkalender','restmull'].includes(intent)?'waste':['bibliothek','bucherei','stadtbucherei'].includes(intent)?'bibliothek-verl':['bus','busabfahrten','haltestelle'].includes(intent)?'mobility':['rathaus','stadtverwaltung'].includes(intent)?'rathaus-verl':['burgerburo','burgerservice','burgeramt'].includes(intent)?'buergerservice-verl':intent==='standesamt'?'standesamt-verl':intent==='offnungszeiten'?'hours-directory':['hallenbad','freibad','schwimmbad','schwimmbader','bader'].includes(intent)?'pools':['saalmieten','raummieten','mietraume'].includes(intent)?'rooms-directory':['stadtarchiv','stadtgeschichte','verlfruher','fruher','stadtchronik','chronik','historischerstadtrundgang','stadtrundgang','heimatgeschichte','geschichte','familienforschung','ahnenforschung'].includes(intent)?'history':'';
 const preferred=searchPriority(term)||primary;
 return appSearchRecords(data,today).filter(r=>intent!=='bus'||r.section==='mobility').map(r=>{
  if(todayQuery)return {...r,score:r.kind==='Veranstaltungen'&&r.date===today?1200:0,approximate:false};
  const heading=searchScore(term,r.title),context=searchScore(term,[r.title,r.description,r.kind,r.aliases].join(' '));
  const translated=matchesSearch(q,[r.title,r.description,r.aliases].join(' '));
  return {...r,score:(r.id===preferred?1200:0)+heading*3+context+(translated?10:0)+(context&&r.kind!=='Nachrichten'?150:0)+(r.kind==='Suchbereich'&&heading>=80?100:0),approximate:context>0&&context<50};
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score)
 .filter((x,i,all)=>all.findIndex(y=>y.section===x.section&&y.title===x.title)===i).slice(0,30);
}
