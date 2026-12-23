import {getText,dom,all,txt} from './sources.mjs';

const DAYS=['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'];
const ENGLISH=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const SHORT=['Mo','Tu','We','Th','Fr','Sa','Su'];
const blankWeek=()=>Array.from({length:7},()=>null);
export const OPENING_SOURCES=[
 {id:'schumacher-cafe-verl',title:'Bäckerei Schumacher · Café Verl',address:'Paderborner Straße 41, 33415 Verl',category:'Bäckereien & Cafés',aliases:'Bäckerei Backstube Schumacher Schumachers Cafe Brot Brötchen',sourceURL:'https://www.schumachers-backstube.de/filialen/cafe-verl',parser:'schumacher',slug:'cafe-verl'},
 {id:'schumacher-cafe-kaunitz',title:'Bäckerei Schumacher · Café Kaunitz',address:'Fürst-Wenzel-Platz 8, 33415 Verl-Kaunitz',category:'Bäckereien & Cafés',aliases:'Bäckerei Backstube Schumacher Schumachers Cafe Brot Brötchen',sourceURL:'https://www.schumachers-backstube.de/filialen/cafe-kaunitz',parser:'schumacher',slug:'cafe-kaunitz'},
 {id:'schumacher-backerei-am-netto',title:'Bäckerei Schumacher · am Netto',address:'Gütersloher Straße 71, 33415 Verl',category:'Bäckereien & Cafés',aliases:'Bäckerei Backstube Schumacher Schumachers Cafe Brot Brötchen',sourceURL:'https://www.schumachers-backstube.de/filialen/backerei-am-netto',parser:'schumacher',slug:'backerei-am-netto'},
 {id:'schumacher-backerei-gutersloher-strasse',title:'Bäckerei Schumacher · Gütersloher Straße',address:'Gütersloher Straße 299, 33415 Verl',category:'Bäckereien & Cafés',aliases:'Bäckerei Backstube Schumacher Schumachers Cafe Brot Brötchen',sourceURL:'https://www.schumachers-backstube.de/filialen/backerei-gutersloher-strasse',parser:'schumacher',slug:'backerei-gutersloher-strasse'},
 {id:'rathaus-verl',title:'Rathaus Verl · Stadtverwaltung',address:'Paderborner Straße 5, 33415 Verl',category:'Ämter',aliases:'Verwaltung Rathaus Stadtverwaltung Stadt',sourceURL:'https://www.verl.de/service/oeffnungszeiten.html',parser:'city-administration'},
 {id:'buergerservice-verl',title:'Bürgerbüro Verl · Bürgerservice',address:'Paderborner Straße 5, 33415 Verl',category:'Ämter',aliases:'Bürgeramt Bürgerservice Bürgerbüro Personalausweis',sourceURL:'https://www.verl.de/service/oeffnungszeiten.html',parser:'city-citizens'},
 {id:'standesamt-verl',title:'Standesamt Verl · vor Ort',address:'Paderborner Straße 5, 33415 Verl',category:'Ämter',aliases:'Standesamt Rathaus Heiraten Urkunden',sourceURL:'https://www.verl.de/service/oeffnungszeiten.html',parser:'city-registry'},
 {id:'edeka-luening-suerenheide',title:'EDEKA LÜNING Sürenheide',address:'Thaddäusstraße 80, 33415 Verl',category:'Lebensmittel',sourceURL:'https://www.edeka.de/maerkte/802171/',parser:'edeka',streetPattern:'Thaddäusstr.*80'},
 {id:'proarbeit-secondhand-verl',title:'Pro Arbeit Secondhand Verl',address:'Paderborner Straße 10, 33415 Verl',category:'Non-Food',aliases:'Secondhand Gebraucht Möbel Kleidung Spielzeug Bücher Waren',sourceURL:'https://www.proarbeit.info/secondhand/verl/',parser:'proarbeit'},
 {id:'brotstube-verl',title:'Die Brotstube',address:'Wilhelmstraße 1, 33415 Verl',category:'Bäckereien & Cafés',aliases:'Bäckerei Brot Kuchen Gebäck Cafe',sourceURL:'https://die-brotstube.de/',parser:'brotstube'},
 {id:'baeren-apotheke-verl',title:'Bären-Apotheke',address:'Gütersloher Straße 35, 33415 Verl',category:'Drogerie & Gesundheit',aliases:'Apotheke Medikamente Bärenapotheke',sourceURL:'https://www.baeren-apotheke-verl.de/',parser:'pharmacy-json'},
 {id:'fuerst-wenzel-apotheke',title:'Fürst-Wenzel-Apotheke',address:'Paderborner Straße 442, 33415 Verl-Kaunitz',category:'Drogerie & Gesundheit',aliases:'Apotheke Medikamente Kaunitz',sourceURL:'https://www.fuerst-wenzel-apotheke.de/kontakt/',parser:'pharmacy-week'},
 {id:'wittkemper-verl',title:'Wittkemper',address:'Gütersloher Straße 53, 33415 Verl',category:'Non-Food',aliases:'Haushalt Spielwaren Geschenke Shop',sourceURL:'https://www.wittkemper-verl.de/',parser:'wittkemper'},
 {id:'modehaus-starp',title:'Modehaus Starp',address:'Fürstenstraße 4–8, 33415 Verl-Kaunitz',category:'Non-Food',aliases:'Mode Kleidung Brautmode Kaunitz',sourceURL:'https://www.starp.org/kontakt/',parser:'starp'},
 {id:'aldi-verl-westfalenweg',title:'ALDI Nord',address:'Westfalenweg 8, 33415 Verl',category:'Lebensmittel',sourceURL:'https://www.aldi-nord.de/filialen-und-oeffnungszeiten/verl/westfalenweg-8/3181758.html',parser:'aldi'},
 {id:'lidl-verl-westring',title:'Lidl',address:'Westring 11, 33415 Verl',category:'Lebensmittel',sourceURL:'https://www.lidl.de/s/de-DE/filialen/verl/westring-11/',parser:'lidl'},
 {id:'sb-luening-verl',title:'sb LÜNING',address:'Österwieher Str. 16, 33415 Verl',category:'Lebensmittel',sourceURL:'https://www.sb-luening.de/standorte/verl',parser:'luening'},
 {id:'rossmann-verl-westfalenweg',title:'ROSSMANN',address:'Westfalenweg 16, 33415 Verl',category:'Drogerie & Gesundheit',sourceURL:'https://www.rossmann.de/de/filialen/nordrhein-westfalen/verl/westfalenweg-16.html',parser:'rossmann'},
 {id:'edeka-niederschulte-verl',title:'EDEKA Niederschulte',address:'Oesterwieher Straße 20, 33415 Verl',category:'Lebensmittel',sourceURL:'https://www.edeka.de/maerkte/071796/',parser:'edeka'},
 {id:'wertstoffhof-verl',title:'Wertstoffhof Verl',address:'Ewersweg 5, Verl',category:'Entsorgung',aliases:'Recyclinghof Wertstoffe Entsorgung Abfall',sourceURL:'https://www.verl.de/service/abfallentsorgung/haeufige-fragen-zur-abfallentsorgung.html',parser:'waste'},
 {id:'gartenabfallannahme-marienstrasse',title:'Gartenabfallannahme Marienstraße',address:'Marienstraße, Kaunitz',category:'Entsorgung',aliases:'Kompost Kompostabgabe Grünabfall Grünschnitt Rasenschnitt Gartenabfall Laub',sourceURL:'https://www.verl.de/service/abfallentsorgung/gartenabfaelle.html',parser:'garden'},
 {id:'coworking-verl-hauptstrasse',title:'Coworking Verl · Hauptstraße',address:'Hauptstraße 22, 33415 Verl',category:'Coworking',aliases:'Büro Arbeitsplatz Schreibtisch Coworking',sourceURL:'https://coworking-verl.de/',sourceLabel:'Offizielle Zugangs- und Sprechzeiten',parser:'coworking-verl',addressPattern:'Hauptstraße 22'},
 {id:'coworking-verl-paderborner',title:'Coworking Verl · Paderborner Straße',address:'Paderborner Straße 13, 33415 Verl',category:'Coworking',aliases:'Büro Arbeitsplatz Schreibtisch Coworking',sourceURL:'https://coworking-verl.de/',sourceLabel:'Offizielle Zugangs- und Sprechzeiten',parser:'coworking-verl',addressPattern:'Paderborner Straße 13'},
 {id:'besprechungsraeume-bibliothek-verl',title:'Besprechungsräume · Bibliothek Verl',address:'Hauptstraße 15, 33415 Verl',category:'Coworking',aliases:'Coworking Lernraum Besprechungsraum Seminarraum Gruppenraum Arbeitsplatz Meeting Raum Raumbuchung',sourceURL:'https://www.bibliothek.verl.de/de/service/raumbuchung.php',sourceLabel:'Räume und Buchung ansehen',availabilityLabel:'Mit Reservierung · 4 oder 8 Plätze',parser:'library-rooms'},
 {id:'bibliothek-verl',title:'Bibliothek Verl',address:'Hauptstraße 15, 33415 Verl',category:'Bibliothek',sourceURL:'https://www.bibliothek.verl.de/de/ueber-uns/oeffnungszeiten.php',parser:'library'}
];
export const GARDEN_SPECIAL_URL='https://www.verl.de/aktuelles/gartenabfallannahme-zusaetzliche-zeiten-und-kostenlose-laubabgabe.html';
export const ACCESS_URL='https://www.verl.de/aktuelles/uebersicht-ueber-aktuelle-baustellen-im-stadtgebiet.html';
export const LIBRARY_NOTICE_URL='https://www.bibliothek.verl.de/de/aktuelles/meldungen/vormittags_keine_open-library_2026-11-25-Kopie.php';
export const LIBRARY_HOLIDAY_URL='https://www.bibliothek.verl.de/de/aktuelles/meldungen/weihnachts-schliesszeit.php';

export const CIVIC_HOLIDAY_URL='https://www.verl.de/aktuelles/rathaus-vom-24-dezember-bis-zum-3-januar-geschlossen.html';
const CIVIC_HOLIDAY_END='2027-01-03';
const CIVIC_HOLIDAY_OFFICES=new Set(['rathaus-verl','buergerservice-verl','standesamt-verl']);

export function parseCivicHoliday(html){
 const text=txt(dom(html)).replace(/\s+/g,' ');
 if(!/09\.12\.2026/.test(text)||
    !/Stadtverwaltung und der Bürgerservice bleiben vom 24\. Dezember bis einschließlich 3\. Januar geschlossen/.test(text)||
    !/29\. Dezember, von 9 bis 12 Uhr geöffnet.{0,220}ausschließlich Sterbefallanzeigen von Bestattern/.test(text))
   throw Error('Städtische Weihnachtsschließzeit nicht eindeutig bestätigt');
 const dates=Array.from({length:11},(_,i)=>new Date(Date.UTC(2026,11,24+i)).toISOString().slice(0,10));
 return dates.map(date=>({date,ranges:[],reason:'published-closure'}));
}

export const YEAR_END_WASTE_URL='https://www.verl.de/aktuelles/oeffnungszeiten-von-wertstoffhof-und-gartenabfallannahme.html';
const YEAR_END_WASTE_END='2027-01-06';
export function parseYearEndWaste(html){
 const root=dom(html),dates=all(root,n=>n.tag==='time'&&(n.attrs.itemprop||'').split(/\s+/).includes('datePublished'));
 const raw=dates[0]?.attrs.datetime||'',published=raw.match(/^(\d{4}-\d{2}-\d{2})(?:$|T)/)?.[1];
 const visible=txt(dates[0]).match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
 const bodies=all(root,n=>(n.attrs?.itemprop||'').split(/\s+/).includes('articleBody'));
 const titles=all(root,n=>n.tag==='h1').map(txt);
 // Validate the notice's own publication date and season, not a particular revision
 // day or an unrelated date in navigation/related news. Invalid/ambiguous pages fail closed.
 if(dates.length!==1||!published||!Number.isFinite(Date.parse(raw))||
    new Date(published+'T12:00:00Z').toISOString().slice(0,10)!==published||
    published<'2026-12-01'||published>YEAR_END_WASTE_END||
    visible&&`${visible[3]}-${visible[2].padStart(2,'0')}-${visible[1].padStart(2,'0')}`!==published||
    bodies.length!==1||titles.length!==1||titles[0]!=='Öffnungszeiten von Wertstoffhof und Gartenabfallannahme')
   throw Error('Datierung oder Inhalt der städtischen Jahreswechselmeldung nicht eindeutig bestätigt');
 const text=txt(bodies[0]).replace(/\s+/g,' ');
 if(!/Wertstoffhof am 26\. Dezember geschlossen/.test(text)||
    !/Ab dem 2\. Januar.{0,80}samstags.{0,80}von 8 bis 13 Uhr/.test(text)||
    !/Hinweis für den 2\. Januar\s*:?.{0,180}an diesem Tag keine Sonderabfälle angenommen werden/.test(text)||
    !/Mittwoch, 6\. Januar, von 14 bis 18 Uhr/.test(text)||
    !/Annahme auf Papier und Verpackungen beschränkt/.test(text)||
    !/Andere Abfälle können an diesem Nachmittag nicht angenommen werden/.test(text)||
    !/am 25\. Dezember .{0,40}am 1\. Januar .{0,30}geschlossen/.test(text))
   throw Error('Städtische Zeiten zum Jahreswechsel nicht eindeutig bestätigt');
 return {
  'wertstoffhof-verl':{specialHours:[{date:'2026-12-26',ranges:[]},
    {date:'2027-01-02',ranges:[['08:00','13:00']],note:'Keine Sonderabfälle.'},
    {date:'2027-01-06',ranges:[['14:00','18:00']],note:'Ausschließlich Papier und Verpackungen.'}],
   notes:['Am 2. Januar 2027 von 8 bis 13 Uhr keine Sonderabfälle. Die übrigen Annahmebereiche bleiben geöffnet.',
    'Sonderöffnung am 6. Januar 2027 von 14 bis 18 Uhr ausschließlich für Papier und Verpackungen. Keine anderen Abfälle.']},
  'gartenabfallannahme-marienstrasse':{specialHours:[{date:'2026-12-25',ranges:[]},{date:'2027-01-01',ranges:[]}],
   notes:['Am 25. Dezember 2026 und 1. Januar 2027 geschlossen.']}
 };
}
// Emergency numbers the city names for the closing days; shown only while the notice confirms all of them.
export function parseCivicEmergency(html){
 const text=txt(dom(html)).replace(/\s+/g,' ');
 const numbers=[/05246 ?\/ ?961-273/,/05246 ?\/ ?67 ?87/,/05242 ?\/ ?579-770/,/02588 ?\/ ?930-165/];
 if(!numbers.every(n=>n.test(text)))return [];
 return [
  'Kinderschutz: werktags bis 16.30 Uhr 05246 961-273, sonst Polizei-Notruf 110.',
  'Abwasser im öffentlichen Kanalnetz: Bereitschaftsdienst 05246 6787.',
  'Müllabfuhr: Restmüll, Bio- und Gelbe Tonne PreZero 05242 579-770; Papiertonne Grumbach Recycling 02588 930-165.'
 ];
}

export function timeRanges(value=''){
 const out=[];
 for(const m of value.matchAll(/(\d{1,2})(?:[.:](\d{2}))?\s*(?:bis|–|—|-)\s*(\d{1,2})(?:[.:](\d{2}))?/g)){
  const a=`${m[1].padStart(2,'0')}:${m[2]||'00'}`,b=`${m[3].padStart(2,'0')}:${m[4]||'00'}`;
  if(+m[1]>23||+m[3]>24||+(m[2]||0)>59||+(m[4]||0)>59||a>=b||b>'24:00')continue;
  out.push([a,b]);
 }
 return out;
}
function validateWeek(week,minDays=1){
 if(week.length!==7||week.filter(x=>x!==null).length<minDays||!week.some(x=>x?.length))throw Error('Öffnungszeiten nicht ausreichend bestätigt');
 return week;
}
export function tableWeek(table){
 const week=blankWeek();
 for(const tr of all(table,n=>n.tag==='tr')){
  const cells=all(tr,n=>n.tag==='td'||n.tag==='th').map(txt),i=DAYS.indexOf((cells[0]||'').replace(/:$/,''));
  if(i<0)continue;
  const content=cells.slice(1).join(' '),ranges=timeRanges(content);
  if(ranges.length)week[i]=ranges;else if(/geschlossen/i.test(content))week[i]=[];
 }
 return week;
}
export function jsonLDObjects(html){
 const out=[];
 function walk(o){if(!o||typeof o!=='object')return;if(Array.isArray(o)){o.forEach(walk);return;}out.push(o);if(o['@graph'])walk(o['@graph']);}
 for(const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
  try{walk(JSON.parse(m[1]));}catch{
   // Some official pages contain literal line breaks inside JSON string values.
   try{walk(JSON.parse(m[1].replace(/"(?:\\.|[^"\\])*"/g,s=>s.replace(/[\r\n\t]/g,' '))));}catch{}
  }
 }
 return out;
}
export function jsonLDWeek(object){
 const week=blankWeek();
 if(object.openingHoursSpecification){for(const row of [].concat(object.openingHoursSpecification)){
  const ranges=timeRanges(`${String(row.opens||'').slice(0,5)}-${String(row.closes||'').slice(0,5)}`);
  if(!ranges.length)continue;
  for(const day of [].concat(row.dayOfWeek||[])){const i=ENGLISH.indexOf(String(day).split('/').at(-1));if(i>=0)week[i]=[...(week[i]||[]),...ranges];}
 }}
 if(typeof object.openingHours==='string')for(const part of object.openingHours.split(',')){
  const m=part.trim().match(/^(Mo|Tu|We|Th|Fr|Sa|Su)\s+(.+)$/);if(m){const ranges=timeRanges(m[2]);if(ranges.length)week[SHORT.indexOf(m[1])]=ranges;}
 }
 return validateWeek(week,6);
}
function specialLD(object){
 return [].concat(object.specialOpeningHoursSpecification||[]).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.validFrom||'')&&x.validFrom===x.validThrough).map(x=>({date:x.validFrom,ranges:x.opens&&x.closes?timeRanges(`${x.opens}-${x.closes}`):[]}));
}
const ownNotes={
 waste:['Für Abfälle aus Verler Privathaushalten. Gültigen Personalausweis mitbringen. An gesetzlichen Feiertagen geschlossen. Annahmearten und mögliche Gebühren bitte im Original prüfen.'],
 garden:['Annahme für Verler Bürgerinnen und Bürger; gültigen Personalausweis mitbringen. Andere Gartenabfälle sind nicht pauschal kostenlos.'],
 library:['Open Library: Zugang ohne Personal nur mit freigeschaltetem Open-Library-Ausweis für Erwachsene. Die Zustimmung zu den Nutzungsbedingungen ist erforderlich.'],
 shops:['Sonderöffnungen, Betriebsferien und kurzfristige Änderungen bitte bei der Filiale prüfen.']
};
export function parseOpeningHours(html,definition){
 const p=typeof definition==='string'?definition:definition.parser,root=dom(html),text=txt(root).replace(/&(?:ndash|mdash);/g,'–');
 if(p==='coworking-verl'){
  const contact=text.match(/Büro-Öffnungszeiten\s+24\s*\/\s*7 mit eigenem Zugang\s+Sprechzeiten\s+Montag bis Freitag\s+(.{1,35}?)\s+Am Wochenende/i);
  const ranges=contact?timeRanges(contact[1].replace(/\s*Uhr\b/gi,'')):[];
  if(!text.includes(definition.addressPattern)||ranges.length!==1)throw Error('Standort oder Zugangszeiten nicht eindeutig bestätigt');
  return {week:blankWeek(),specialHours:[],availabilityLabel:'Eigener Zugang: 24/7',notes:[
   'Mit eigenem Zugang täglich rund um die Uhr. Das sind keine öffentlichen Besuchszeiten.',
   'Sprechzeiten: Mo–Fr '+ranges[0].join('–')+' Uhr. Für Besuche und Probearbeit vorher beim Anbieter nachfragen.'
  ]};
 }
 if(p==='library-rooms'){
  const paths=all(root,n=>n.tag==='a').map(n=>n.attrs.href||'');
  if(!/Raum 01 buchen[\s\S]{0,160}bis zu 4 Personen/.test(text)||!/Raum 02 buchen[\s\S]{0,160}bis zu 8 Personen/.test(text)||
     !/30 Minuten bis zu 2 Stunden/.test(text)||!/Display[\s\S]{0,100}Whiteboard/.test(text)||
     !/Servicezeiten stehen die Räume allen Interessierten/.test(text)||!/Open-Library-Ausweis/.test(text)||
     !['bibliothek-raum01','bibliothek-raum02'].every(slug=>paths.includes('https://booking.locaboo.com/de/stadtverwaltung-verl/'+slug)))throw Error('Raumangebot oder Buchungslinks nicht eindeutig bestätigt');
  return {week:blankWeek(),specialHours:[],notes:[
   'Zwei Räume für bis zu 4 bzw. 8 Personen, jeweils mit Display und Whiteboard. Pro Buchung 30 Minuten bis 2 Stunden.',
   'Während der Servicezeiten auch ohne Bibliotheksausweis. Außerhalb dieser Zeiten nur mit freigeschaltetem Open-Library-Ausweis. Termine über die Buchungskalender der Bibliothek.'
  ]};
 }
 let week=blankWeek(),openLibraryWeek,specialHours=[],notes=[...(ownNotes[p]||ownNotes.shops)];
 if(p==='lidl'||p==='edeka'||p==='rossmann'){
  const object=jsonLDObjects(html).find(x=>/^(GroceryStore|Store)$/.test(x['@type']||'')&&(/Verl/i.test(x.name||'')||/Verl/i.test(x.address?.addressLocality||'')));
  if(!object)throw Error('Offizielle Filialdaten fehlen');
  const street=String(object.address?.streetAddress||'');
  if((p==='lidl'&&!/Westring\s*11/i.test(street))||(p==='edeka'&&!(definition.streetPattern?new RegExp(definition.streetPattern,'i'):/Oesterwieher.*20/i).test(street))||(p==='rossmann'&&!/Westfalenweg\s*16/i.test(street)))throw Error('Filialadresse nicht bestätigt');
  week=jsonLDWeek(object);specialHours=specialLD(object);
  if(/(?:Sonntag|So)\s*:?\s*Geschlossen/i.test(text))week[6]=[];
 }else if(p?.startsWith('city-')){
  const bounds=p==='city-citizens'?['Bürgerservice Öffnungszeiten Tag Uhrzeit','Verwaltung Öffnungszeiten Tag Uhrzeit']:p==='city-administration'?['Verwaltung Öffnungszeiten Tag Uhrzeit','Standesamt Öffnungszeiten Tag Uhrzeit']:['Standesamt Öffnungszeiten Tag Uhrzeit','Hallenbad Öffnungszeiten Tag Uhrzeit'];
  const start=text.lastIndexOf(bounds[0]),end=text.indexOf(bounds[1],start+bounds[0].length);
  if(start<0||end<0)throw Error('Städtischer Bereich nicht eindeutig gefunden');
  const relevant=text.slice(start+bounds[0].length,end).split(new RegExp('('+DAYS.join('|')+')','g'));
  for(let i=1;i<relevant.length;i+=2){const n=DAYS.indexOf(relevant[i]),v=relevant[i+1]||'';if(n<0)continue;const ranges=timeRanges(v);if(/nur telefonisch/i.test(v)){if(p==='city-registry')week[n]=[];continue;}if(ranges.length)week[n]=ranges;else if(/geschlossen/i.test(v))week[n]=[];}
  validateWeek(week,7);
  notes=p==='city-registry'?['Montag, Dienstag, Mittwoch und Freitag nennt die Stadt nur telefonische Erreichbarkeit. Die Anzeige zeigt den Besuch vor Ort.']:p==='city-citizens'?['Außerhalb der veröffentlichten Zeiten sind laut Stadt Terminvereinbarungen möglich.']:[];
 }else if(p==='proarbeit'){
  if(!/Paderborner (?:Straße|Str\.)\s*10/i.test(text))throw Error('Verler Filiale nicht eindeutig');
  const m=text.match(/Dienstag\s*(?:bis|–|-)\s*Freitag:?\s*([\d.:]+\s*(?:bis|–|-)\s*[\d.:]+)\s*Uhr\s*Samstag:?\s*([\d.:]+\s*(?:bis|–|-)\s*[\d.:]+)\s*Uhr/i);
  if(!m)throw Error('Zeiten bei Pro Arbeit nicht eindeutig gefunden');
  for(let i=1;i<=4;i++)week[i]=timeRanges(m[1]);week[5]=timeRanges(m[2]);validateWeek(week,5);
 }else if(p==='pharmacy-json'){
  const obj=jsonLDObjects(html).find(x=>/Bären-Apotheke/.test(x.name||'')&&/Gütersloher.*35/.test(x.address?.streetAddress||'')&&x.address?.addressLocality==='Verl');
  if(!obj)throw Error('Apotheke nicht eindeutig');week=jsonLDWeek(obj);
  notes=['Reguläre Öffnungszeiten; Apotheken-Notdienst separat prüfen.'];
 }else if(p==='pharmacy-week'||p==='brotstube'){
  const start=p==='pharmacy-week'?text.lastIndexOf('Öffnungszeiten Montag'):text.indexOf('Mo: geschlossen');
  const end=p==='pharmacy-week'?text.indexOf('©',start):text.indexOf('Standorte',start);
  if(start<0||end<0||!(p==='pharmacy-week'?/Paderborner.{0,30}442/i:/Wilhelmstraße\s*1\b/i).test(text))throw Error('Öffnungszeiten oder Adresse nicht eindeutig');
  const labels=p==='pharmacy-week'?DAYS:['Mo','Di','Mi','Do','Fr','Sa','So'];
  const section=text.slice(start,end);const weekly=p==='brotstube'?section.split(/Weihnachtszeit|Betriebsferien|Sonderöffnungszeiten/i)[0]:section;
  const pieces=weekly.split(new RegExp('\\b('+labels.join('|')+')(?:\\b|:)','g'));
  for(let i=1;i<pieces.length;i+=2){const n=labels.indexOf(pieces[i]),v=pieces[i+1]||'',h=timeRanges(v);if(/^\s*:?\s*geschlossen\b/i.test(v))week[n]=[];else if(h.length)week[n]=h;}
  validateWeek(week,p==='pharmacy-week'?6:7);
  notes=p==='pharmacy-week'?['Reguläre Öffnungszeiten; Apotheken-Notdienst separat prüfen.']:['Die Zeiten gelten für das Ladengeschäft, nicht für den Verkaufsautomaten.'];
  if(p==='brotstube'&&/Heiligabend 8\.00\s*–\s*12\.00Uhr Betriebsferien von 25\.12\.\s*–\s*2\.01\./i.test(section)){
   specialHours.push({date:'2026-12-24',ranges:[['08:00','12:00']]});
   for(let i=0;i<9;i++)specialHours.push({date:new Date(Date.UTC(2026,11,25+i)).toISOString().slice(0,10),ranges:[]});
  }
 }else if(p==='wittkemper'){
  const m=text.match(/Montag bis Freitag:\s*(.*?)\s*Samstag:\s*([\d.:]+ Uhr\s*[-–]\s*[\d.:]+ Uhr)/i);
  if(!m||!/Gütersloher Str\.\s*53/i.test(text))throw Error('Zeiten bei Wittkemper nicht eindeutig');
  const day=timeRanges(m[1].replace(/ Uhr/g,'')),sat=timeRanges(m[2].replace(/ Uhr/g,''));
  if(day.length!==2||sat.length!==1)throw Error('Geteilte Ladenzeiten nicht eindeutig');
  for(let i=0;i<5;i++)week[i]=day;week[5]=sat;
 }else if(p==='starp'){
  const m=text.match(/Mo, Mi, Do, Fr:\s*([^:]*?Uhr)\s*Di:\s*geschlossen\s*Sa:\s*([^:]*?Uhr)/i);
  if(!m||!/Fürstenstraße\s*4[-–]8/i.test(text))throw Error('Modehaus oder Zeiten nicht eindeutig');
  for(const i of [0,2,3,4])week[i]=timeRanges(m[1]);week[1]=[];week[5]=timeRanges(m[2]);validateWeek(week,6);
 }else if(p==='schumacher'){
  const cls=(node,key)=>(node.attrs?.class||'').split(/\s+/).includes(key);
  const tables=all(root,n=>cls(n,'opening-hours-table')&&cls(n,'unterseite'));
  if(tables.length!==1||!definition.slug)throw Error('Die konkrete Schumacher-Filiale war nicht eindeutig');
  for(const [i,d] of ENGLISH.entries()){
   const matches=all(tables[0],n=>cls(n,d.toLowerCase()+definition.slug)&&!cls(n,'w-condition-invisible'));
   if(matches.length!==1)throw Error('Tageszeiten der Filiale nicht eindeutig: '+d);
   const from=txt(all(matches[0],n=>cls(n,'opens'))[0]),to=txt(all(matches[0],n=>cls(n,'closes'))[0]);
   if(/^geschlossen$/i.test(from)){week[i]=[];continue;}
   if(!/^\d{2}:\d{2}$/.test(from)||!/^\d{2}:\d{2}$/.test(to))throw Error('Filialzeiten nicht bestätigt: '+d);
   const values=timeRanges(from+'–'+to);if(values.length!==1)throw Error('Unplausible Filialzeit: '+d);week[i]=values;
  }
  validateWeek(week,7);
 }else if(p==='aldi'){
  if(!/Westfalenweg\s*8/i.test(text))throw Error('ALDI-Filiale nicht bestätigt');
  const tables=all(root,n=>n.tag==='table');
  const parsed=tables.map(tableWeek).find(w=>w.filter(x=>x!==null).length===7);
  if(!parsed)throw Error('ALDI-Wochentabelle nicht auswertbar');week=parsed;
  for(const table of tables)for(const tr of all(table,n=>n.tag==='tr')){
   const cells=all(tr,n=>n.tag==='td'||n.tag==='th').map(txt),m=(cells[0]||'').match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
   if(m&&(/geschlossen/i.test(cells.slice(1).join(' '))||timeRanges(cells.slice(1).join(' ')).length))specialHours.push({date:`${m[3]}-${m[2]}-${m[1]}`,ranges:/geschlossen/i.test(cells.slice(1).join(' '))?[]:timeRanges(cells.slice(1).join(' '))});
  }
 }else if(p==='luening'){
  if(!/Österwieher Str\.\s*16/i.test(text))throw Error('LÜNING-Filiale nicht bestätigt');
  const m=text.match(/Montag\s*-\s*Freitag:\s*([\d\s:bis]+Uhr)\s*Samstag:\s*([\d\s:bis]+Uhr)/i);
  if(!m)throw Error('LÜNING-Öffnungszeiten nicht auswertbar');
  const weekdays=timeRanges(m[1]),sat=timeRanges(m[2]);if(!weekdays.length||!sat.length)throw Error('LÜNING-Zeiten unvollständig');
  for(let i=0;i<5;i++)week[i]=weekdays;week[5]=sat;
 }else if(p==='waste'){
  const m=text.match(/Wertstoffhof am Ewersweg 5 hat jeden Samstag von\s*([\d.:]+\s*bis\s*[\d.:]+)\s*Uhr/);
  if(!m||!timeRanges(m[1]).length)throw Error('Wertstoffhof-Regel nicht bestätigt');
  week[5]=timeRanges(m[1]);
 }else if(p==='garden'){
  const m=text.match(/Gartenabfallannahme an der Marienstraße in Kaunitz[\s\S]{0,160}?jeden Freitag von\s*([\d.:]+\s*bis\s*[\d.:]+)\s*Uhr/);
  if(!m||!timeRanges(m[1]).length)throw Error('Gartenabfallannahme-Regel nicht bestätigt');week[4]=timeRanges(m[1]);
 }else if(p==='library'){
  const tables=all(root,n=>n.tag==='table'),weeks=tables.map(tableWeek).filter(w=>w.some(x=>x?.length));
  if(weeks.length<2||!text.includes('Open-Library-Ausweis'))throw Error('Bibliothekszeiten nicht vollständig auswertbar');
  week=weeks.find(w=>w.filter(x=>x?.length).length===5);openLibraryWeek=weeks.find(w=>w.filter(x=>x?.length).length===7);
  if(!week||!openLibraryWeek||week===openLibraryWeek)throw Error('Personal- und Open-Library-Zeiten nicht unterscheidbar');
 }else throw Error('Unbekannte Öffnungszeitenquelle');
 validateWeek(week);return {week,...(openLibraryWeek?{openLibraryWeek}:{}),specialHours,notes};
}
export function parseGardenSpecial(html){
 const text=txt(dom(html)),date=text.match(/(\d{2})\.(\d{2})\.(20\d{2})/),year=date?.[3];
 const december=text.match(/am Montag,?\s*(\d{1,2})\. Dezember,?\s*von\s*([\d.:]+\s*bis\s*[\d.:]+)\s*Uhr[\s\S]{0,80}?Sonderöffnungstermin/i);
 if(december){
  const final=text.match(/Abgabe von Laub bleibt weiterhin kostenlos[\s\S]{0,85}?bis zum (\d{1,2})\. Dezember,?\s*dem letzten Öffnungstag der Annahmestelle in diesem Jahr/i);
  const day=+december[1],last=+(final?.[1]||0),ranges=timeRanges(december[2]);
  if(!year||!final||day<1||day>31||last<day||last>31||ranges.length!==1||
     new Date(Date.UTC(+year,11,day)).getUTCDay()!==1||
     new Date(Date.UTC(+year,11,last)).getUTCDay()!==5)
   throw Error('Datierte Dezemberöffnung oder letzter Öffnungstag nicht eindeutig bestätigt');
  const iso=n=>year+'-12-'+String(n).padStart(2,'0');
  const closed=Array.from({length:Math.floor((31-last)/7)},(_,i)=>({date:iso(last+7*(i+1)),ranges:[]}));
  return {specialHours:[{date:iso(day),ranges},...closed],notesValidUntil:iso(last),
   notes:[`Laub kann bis einschließlich ${last}. Dezember ${year} kostenlos abgegeben werden. Das ist der letzte Öffnungstag des Jahres.`]};
 }
 const passage=text.match(/an den Montagen\s+([\s\S]{1,180}?)\s+ebenfalls von\s*([\d.:]+\s*bis\s*[\d.:]+)\s*Uhr/i);
 if(!year||!passage)throw Error('Datierte Herbstsonderzeiten fehlen');
 const ranges=timeRanges(passage[2]);if(!ranges.length)throw Error('Herbstsonderzeiten nicht lesbar');
 const specialHours=[];
 for(const m of passage[1].matchAll(/([\d.*\s,und]+)\s+(Oktober|November)/g))for(const day of m[1].matchAll(/(\d{1,2})\./g)){
  const d=`${year}-${m[2]==='Oktober'?'10':'11'}-${day[1].padStart(2,'0')}`;
  if(new Date(d+'T12:00:00Z').getUTCDay()!==1)throw Error('Sondertermin passt nicht zum genannten Montag');
  specialHours.push({date:d,ranges});
 }
 if(specialHours.length!==4)throw Error('Herbstsondertermine unvollständig');
 const notes=/Im Oktober und November kann Laub kostenlos/.test(text)?[`Kostenlose Laubabgabe im Oktober und November ${year}.`]:[];
 return {specialHours,notes,notesValidUntil:year+'-11-30'};
}
export function parseGardenAccess(html){
 const text=txt(dom(html)),i=text.indexOf('Marienstraße | ab 29. Juni'),part=i>=0?text.slice(i,i+1600):'';
 if(!/Gartenabfallannahme bleibt[\s\S]*gewohnten An- und Abfahrtswege erreichbar/.test(part)||!/Öffnungszeiten[\s\S]*Vollsperrung jeweils aufgehoben/.test(part))throw Error('Aktuelle Zufahrtsregel nicht bestätigt');
 return {notes:['Während der Marienstraßenarbeiten bleibt die Gartenabfallannahme laut Stadt zu den Öffnungszeiten über die gewohnten An- und Abfahrtswege erreichbar. Die Vollsperrung wird dafür jeweils aufgehoben.']};
}
export function parseLibraryNotice(html,openLibraryWeek){
 const root=dom(html),text=txt(root),title=all(root,n=>n.tag==='h1').map(txt).join(' ');
 if(!/Technischer Arbeiten.*Open Library.*16\. Dezember.*11 Uhr/i.test(title)||!/01\. Dezember 2026/.test(text))throw Error('Datierter Bibliothekshinweis nicht eindeutig bestätigt');
 const regular=openLibraryWeek?.[2];
 if(!Array.isArray(regular)||regular.length!==1||regular[0][0]!=='08:00'||regular[0][1]!=='20:00')throw Error('Mittwochs-Endzeit für die Open Library nicht bestätigt');
 return {openLibrarySpecialHours:[{date:'2026-12-16',ranges:[['11:00','20:00']]}],notes:['Am 16. Dezember 2026 öffnet die Open Library wegen technischer Arbeiten erst um 11 Uhr. Einzelne Selbstbedienungsfunktionen können vorübergehend eingeschränkt sein.']};
}

export function parseLibraryHoliday(html){
 const root=dom(html),text=txt(root);
 const pictures=all(root,n=>n.tag==='img').map(n=>n.attrs['data-src']||'');
 // The schedule is published as two graphics. Keep the manually verified transcription
 // only while these exact artwork revisions are still referenced by the official notice.
 if(!/Vom 24\. Dezember bis 2\. Januar.*Heiligabend und Silvester ist geschlossen/.test(text.replace(/\s+/g,' '))||
    !['cd76fa24-6e4e3d30','cc3fd719-6e4e3d30'].every(id=>pictures.some(p=>p.endsWith('/'+id+'@ll.png'))))
   throw Error('Bibliotheks-Aushang geändert oder nicht eindeutig bestätigt');
 const days=Array.from({length:11},(_,i)=>new Date(Date.UTC(2026,11,24+i)).toISOString().slice(0,10));
 return {
   title:'Weihnachtsöffnungszeiten der Bibliothek',
   specialHours:days.map(date=>({date,ranges:[]})),
   openLibrarySpecialHours:days.map(date=>({date,ranges:['2026-12-24','2026-12-31'].includes(date)?[]:[['08:00','20:00']]})),
   notes:[
    'Vom 24. Dezember 2026 bis 3. Januar 2027 gibt es keinen Service mit Personal. Ab 4. Januar gelten wieder die üblichen Zeiten.',
    'Vom 25. bis 30. Dezember und vom 1. bis 3. Januar: Open Library von 8 bis 20 Uhr, nur mit freigeschaltetem Ausweis. Am 24. und 31. Dezember geschlossen.',
    'Der Rückgabekasten ist am 31. Dezember und 1. Januar geschlossen.'
   ]
 };
}

const SHORT_DE=['Mo','Di','Mi','Do','Fr','Sa','So'];
function groupedWeek(week){
 const groups=new Map();
 for(const [i,ranges] of week.entries()){
  if(!ranges?.length)continue;
  const times=ranges.map(([a,b])=>a+'–'+b).join(' und ');
  groups.set(times,[...(groups.get(times)||[]),SHORT_DE[i]]);
 }
 return [...groups].map(([times,days])=>days.join('/')+' '+times).join('; ');
}
export function attachLibraryRoomHours(items){
 const rooms=items.find(x=>x.id==='besprechungsraeume-bibliothek-verl');
 const library=items.find(x=>x.id==='bibliothek-verl');
 if(!rooms||rooms.status!=='ok')return items;
 // Scheitert ein einzelner Abruf der Bibliotheksseite, gelten die zuletzt bestätigten Regelzeiten weiter (die Bibliothek
 // selbst zeigt dann ihren Prüfstand); ohne je bestätigten Stand bleiben die Regelzeiten weg.
 const confirmed=library?.status==='ok'||!!library?.checkedAt;
 const staffed=confirmed&&Array.isArray(library.week)?groupedWeek(library.week):'';
 const unstaffed=confirmed&&Array.isArray(library.openLibraryWeek)?groupedWeek(library.openLibraryWeek):'';
 if(staffed&&unstaffed){
  rooms.notes.push('Regulär ohne Ausweis (Servicezeiten): '+staffed+' Uhr.');
  rooms.notes.push('Regulär mit Open-Library-Ausweis: '+unstaffed+' Uhr.');
 }
 rooms.notes.push('Freie Termine und abweichende Zeiten stehen im offiziellen Buchungskalender.');
 return items;
}

export async function refreshOpeningHours(previous={},fetchText=getText){
 const oldItems=previous.items||[];
 const cached=new Map();const get=url=>{if(!cached.has(url))cached.set(url,Promise.resolve().then(()=>fetchText(url)));return cached.get(url);};
 const items=await Promise.all(OPENING_SOURCES.map(async definition=>{
  const old=oldItems.find(x=>x.id===definition.id),{parser,...identity}=definition;
  try{
   const result=parseOpeningHours(await get(definition.sourceURL),definition);
   const checkedAt=new Date().toISOString();
   const item={...identity,...result,checkedAt,status:'ok',attemptedAt:checkedAt};
   if(parser==='garden'){
    item.extraSources=[];
    for(const [kind,sourceURL,parse] of [['specialHours',GARDEN_SPECIAL_URL,parseGardenSpecial],['access',ACCESS_URL,parseGardenAccess]]){
     const oldExtra=old?.extraSources?.find(x=>x.kind===kind&&x.sourceURL===sourceURL);
     try{
      const extra=parse(await fetchText(sourceURL)),at=new Date().toISOString();
      item.extraSources.push({kind,sourceURL,...extra,checkedAt:at,status:'ok',attemptedAt:at});
     }catch(e){item.extraSources.push({...oldExtra,kind,sourceURL,status:'error',error:String(e.message),attemptedAt:new Date().toISOString(),checkedAt:oldExtra?.checkedAt||null});}
    }
    const special=item.extraSources.find(x=>x.kind==='specialHours');
    if(special?.specialHours)item.specialHours=special.specialHours;
    // Notes from extra sources retain their own source timestamps and status.
   }
   if(parser==='library'){
    const asOf=new Date().toISOString().slice(0,10);
    const notices=[
      [LIBRARY_NOTICE_URL,'2026-12-16',html=>parseLibraryNotice(html,item.openLibraryWeek)],
      [LIBRARY_HOLIDAY_URL,'2027-01-03',parseLibraryHoliday]
    ].filter(([,until])=>asOf<=until);
    item.extraSources=await Promise.all(notices.map(async ([sourceURL,,parse])=>{
      const kind='openLibrarySpecialHours',oldExtra=old?.extraSources?.find(x=>x.kind===kind&&x.sourceURL===sourceURL);
      try{
        const extra=parse(await get(sourceURL)),at=new Date().toISOString();
        return {kind,sourceURL,...extra,checkedAt:at,status:'ok',attemptedAt:at};
      }catch(e){
        return {...oldExtra,kind,sourceURL,status:'error',error:String(e.message),attemptedAt:new Date().toISOString(),checkedAt:oldExtra?.checkedAt||null};
      }
    }));
    item.specialHours.push(...item.extraSources.flatMap(s=>s.specialHours||[]));
    item.openLibrarySpecialHours=item.extraSources.flatMap(s=>s.openLibrarySpecialHours||[]).sort((a,b)=>a.date.localeCompare(b.date));
   }
   return item;
  }catch(e){return {...(old||{...identity,week:blankWeek(),specialHours:[],notes:[]}),status:'error',error:String(e.message),checkedAt:old?.checkedAt||null,attemptedAt:new Date().toISOString()};}
 }));
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(new Date());
 if(today<=CIVIC_HOLIDAY_END){
  const kind='specialHours',sourceURL=CIVIC_HOLIDAY_URL;
  const notice=await (async()=>{
   try{
    const html=await get(sourceURL),specialHours=parseCivicHoliday(html),checkedAt=new Date().toISOString();
    return {specialHours,emergency:parseCivicEmergency(html),checkedAt,status:'ok'};
   }catch(e){return {status:'error',error:String(e.message)};}
  })();
  for(const item of items.filter(x=>CIVIC_HOLIDAY_OFFICES.has(x.id))){
   const oldExtra=oldItems.find(x=>x.id===item.id)?.extraSources?.find(x=>x.sourceURL===sourceURL);
   const {emergency=[],...shared}=notice;
   const atCounter=item.id!=='standesamt-verl';
   const extra={...oldExtra,...shared,kind,sourceURL,
    title:'Weihnachtsschließzeit der Stadt Verl',
    notes:[
     'Vom 24. Dezember 2026 bis einschließlich 3. Januar 2027 für den Publikumsverkehr geschlossen.',
     ...(item.id==='standesamt-verl'?['Am 29. Dezember von 9 bis 12 Uhr ausschließlich Sterbefallanzeigen durch Bestattungsunternehmen.']:[]),
     // A failed fetch keeps the numbers confirmed earlier.
     ...(atCounter?(notice.status==='ok'?emergency:(oldExtra?.notes||[]).slice(1)):[])
    ],
    attemptedAt:new Date().toISOString()
   };
   item.extraSources=[...(item.extraSources||[]).filter(x=>x.sourceURL!==sourceURL),extra];
   const days=new Set(extra.specialHours?.map(x=>x.date));
   item.specialHours=[...(item.specialHours||[]).filter(x=>!days.has(x.date)),...(extra.specialHours||[])];
  }
 }else{
  // Also remove the expired notice when the regular source could not be refreshed.
  for(const item of items.filter(x=>CIVIC_HOLIDAY_OFFICES.has(x.id))){
   const prior=item.extraSources?.find(x=>x.sourceURL===CIVIC_HOLIDAY_URL);
   if(!prior)continue;
   const days=new Set(prior.specialHours?.map(x=>x.date));
   item.extraSources=item.extraSources.filter(x=>x.sourceURL!==CIVIC_HOLIDAY_URL);
   item.specialHours=(item.specialHours||[]).filter(x=>!days.has(x.date));
  }
 }
 const yearEnd=YEAR_END_WASTE_URL;
 if(today<=YEAR_END_WASTE_END){
  const notice=await (async()=>{
   try{return {byPlace:parseYearEndWaste(await get(yearEnd)),checkedAt:new Date().toISOString(),status:'ok'};}
   catch(e){return {status:'error',error:String(e.message)};}
  })();
  for(const item of items){
   const oldExtra=oldItems.find(x=>x.id===item.id)?.extraSources?.find(x=>x.sourceURL===yearEnd);
   const found=notice.byPlace?.[item.id]||(notice.status==='error'&&oldExtra);
   if(!found)continue;
   const extra={...oldExtra,specialHours:found.specialHours,notes:found.notes,kind:'specialHours',sourceURL:yearEnd,
    title:'Öffnung rund um den Jahreswechsel',status:notice.status,...(notice.checkedAt?{checkedAt:notice.checkedAt}:{error:notice.error}),attemptedAt:new Date().toISOString()};
   // Listed first, so that its dates win over an older special-hours source for the same place.
   item.extraSources=[extra,...(item.extraSources||[]).filter(x=>x.sourceURL!==yearEnd)];
   const days=new Set(extra.specialHours?.map(x=>x.date));
   item.specialHours=[...(item.specialHours||[]).filter(x=>!days.has(x.date)),...(extra.specialHours||[])];
  }
 }else{
  for(const item of items){
   const prior=item.extraSources?.find(x=>x.sourceURL===yearEnd);
   if(!prior)continue;
   const days=new Set(prior.specialHours?.map(x=>x.date));
   item.extraSources=item.extraSources.filter(x=>x.sourceURL!==yearEnd);
   item.specialHours=(item.specialHours||[]).filter(x=>!days.has(x.date));
  }
 }
 for(const item of items.filter(x=>x.id==='gartenabfallannahme-marienstrasse'))for(const source of item.extraSources||[]){
  if(source.kind==='specialHours'&&source.notesValidUntil&&today>source.notesValidUntil){
   // Avoid mutating an existing snapshot when the underlying source was unavailable.
   item.extraSources=item.extraSources.map(x=>x===source?{...x,notes:[]}:x);
  }
 }
 const success=items.filter(x=>x.status==='ok').map(x=>x.checkedAt).sort();
 return {items:attachLibraryRoomHours(items),checkedAt:success.at(-1)||previous.checkedAt||null,attemptedAt:new Date().toISOString()};
}

