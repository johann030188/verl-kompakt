export const MOBILITY_URLS={city:'https://www.verl.de/stadt-zukunft/mobilitaet/mobil-mit-bus-und-bahn.html',closures:'https://www.verl.de/aktuelles/uebersicht-ueber-aktuelle-baustellen-im-stadtgebiet.html',operator:'https://www.go-on-gbs.de/',line73:'https://www.go-on-gbs.de/verkehrsmeldungen/detail/buslinie-73-baustellenbedingte-fahrplanaenderungen-in-verl/',lineS18:'https://www.go-on-gbs.de/westfalenschnellbus-s18/',stops:'https://haltestellenmonitor.vrr.de/backend/api/stations/search?query=Verl',monitor:'https://haltestellenmonitor.vrr.de/vu/mobiel'};
export function officialMonitorURL(stopId){if(!Number.isInteger(+stopId)||+stopId<=0)throw Error('Ungültige Haltestellen-ID');return MOBILITY_URLS.monitor+'?station='+encodeURIComponent(stopId)+'#/index';}
export function parseStops(payload){if(!Array.isArray(payload?.suggestions))throw Error('Haltestellenverzeichnis nicht auswertbar');return payload.suggestions.filter(r=>Number.isInteger(+r.data)&&/^(?:Verl(?:\s|,)|Sende \(Verl\)\s)/.test(r.value||'')).map(r=>({id:+r.data,name:r.value,monitorURL:officialMonitorURL(r.data)}));}
export function createMobilitySource({getText,dom,all,txt}){
 async function mobility(){
  const [stopsJSON,s18HTML,line73HTML]=await Promise.all([getText(MOBILITY_URLS.stops),getText(MOBILITY_URLS.lineS18),getText(MOBILITY_URLS.line73)]);
  const stops=parseStops(JSON.parse(stopsJSON));if(!stops.some(s=>s.id===23006753))throw Error('Verl Bahnhof nicht im bestätigten Haltestellenverzeichnis');
  const s18PDF=all(dom(s18HTML),n=>n.tag==='a'&&/Linie_S18.*\.pdf$/i.test(n.attrs.href||''))[0];
  const paragraphs=all(dom(line73HTML),n=>n.tag==='p').map(txt),confirmed73=paragraphs.some(s=>s.includes('„Ev. Kirche“')&&s.includes('„Am Bühlbusch“')&&s.includes('bis auf weiteres'));
  return {checkedAt:new Date().toISOString(),sourceURL:MOBILITY_URLS.city,stops,s18:{url:MOBILITY_URLS.lineS18,timetableURL:s18PDF?new URL(s18PDF.attrs.href,MOBILITY_URLS.operator).href:null},disruptions:confirmed73?[{id:'goon-linie73-verl-20260902',title:'Linie 73: Haltestellen in Verl entfallen',line:'73',startDate:'2026-09-02',endDate:null,period:'Seit 2. September 2026 · bis auf Weiteres',summary:'Die Haltestellen Ev. Kirche und Am Bühlbusch werden vorübergehend nicht bedient. Die Linie fährt wegen der Baustelle an der Verler Straße nicht über Lindenstraße und Eichendorffstraße. An der Bühlbuschschule erfolgt der Einstieg Richtung Gütersloh auf der gegenüberliegenden Seite.',source:'go.on / ArGe ÖPNV Gütersloh',sourceURL:MOBILITY_URLS.line73}]:[]};
 }
 return {mobility};
}

// Baustellenübersicht der Stadt Verl: Einträge der Form „<p><strong>Straße | ab 12. November</strong> Text</p>“.
// Übernommen werden Straße, Beginn, das von der Stadt genannte voraussichtliche Ende und der Link. Den Text der
// Stadt übernehmen wir nicht; er dient nur der Einordnung (Sperrung, Erreichbarkeit der Gartenabfallannahme).
export const CITY_WORKS_TEXT={
 closure:'Laut Baustellenübersicht der Stadt Verl ist hier eine Straßensperrung eingerichtet. Welcher Abschnitt betroffen ist, steht in der Originalmeldung.',
 works:'Laut Baustellenübersicht der Stadt Verl laufen hier Bauarbeiten. Betroffene Abschnitte und den aktuellen Stand nennt die Originalmeldung.',
 garden:'Laut Baustellenübersicht der Stadt Verl ist hier eine Straßensperrung eingerichtet. Die Gartenabfallannahme bleibt laut Stadt zu ihren Öffnungszeiten erreichbar.'
};
const MONTHS=['januar','februar','märz','april','mai','juni','juli','august','september','oktober','november','dezember'];
const strip=s=>String(s).replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/\s+/g,' ').trim();
const berlinDay=now=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(now);
// „12. November“ ohne Jahr: das letzte solche Datum, höchstens 60 Tage in der Zukunft (angekündigte Baustellen).
export function worksStartDate(text,now=new Date()){
 const m=String(text).trim().match(/^(\d{1,2})\.\s*([A-Za-zÄÖÜäöü]+)(?:\s+(\d{4}))?$/);
 const month=m?MONTHS.indexOf(m[2].toLowerCase()):-1;if(!m||month<0)return null;
 const pad=n=>String(n).padStart(2,'0'),day=+m[1];
 if(m[3])return `${m[3]}-${pad(month+1)}-${pad(day)}`;
 const limit=new Date(now.getTime()+60*86400000).toISOString().slice(0,10);
 for(let y=+berlinDay(now).slice(0,4)+1;y>=2000;y--){const d=`${y}-${pad(month+1)}-${pad(day)}`;if(d<=limit)return d;}
 return null;
}
const germanDate=iso=>{const [y,m,d]=iso.split('-');return `${+d}. ${MONTHS[+m-1][0].toUpperCase()+MONTHS[+m-1].slice(1)} ${y}`;};
export function parseCityWorks(html,now=new Date(),sourceURL=MOBILITY_URLS.closures){
 if(!/Übersicht über aktuelle Baustellen/.test(html))throw Error('Baustellenübersicht der Stadt nicht erkannt');
 const out=[];
 for(const m of String(html).matchAll(/<p>\s*<strong>([^<|]{2,80}?)\s*\|\s*ab\s+([^<|]{3,40}?)\s*(?:\|\s*)?<\/strong>([\s\S]*?)<\/p>/g)){
  const name=strip(m[1]),startDate=worksStartDate(strip(m[2]),now),text=strip(m[3]);
  if(!name||!startDate)continue;
  const closure=/vollsperrung|voll gesperrt|gesperrt/i.test(text),garden=closure&&/Gartenabfallannahme[^.]*erreichbar/.test(text);
  const end=text.match(/voraussichtlich bis ((?:Ende|Anfang|Mitte) [^.]{0,40}?\d{4})/)?.[1]||text.match(/bis ((?:Ende|Anfang|Mitte) [^.]{0,40}?\d{4}) (?:vorgesehen|geplant)/)?.[1]||null;
  const slug=name.toLowerCase().replace(/ß/g,'ss').replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  out.push({id:`stadt-${slug}-${startDate.replace(/-/g,'')}`,title:`${name}: ${closure?'Straßensperrung':'Baustelle'}`,startDate,endDate:null,period:`Seit ${germanDate(startDate)}`+(end?` · laut Stadt bis ${end} geplant`:''),summary:garden?CITY_WORKS_TEXT.garden:closure?CITY_WORKS_TEXT.closure:CITY_WORKS_TEXT.works,source:'Stadt Verl',sourceURL});
 }
 return out;
}
