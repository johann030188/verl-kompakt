import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCityNewsList,parseCityNewsDate,parseLibraryNews,parseRSS,parseRadioNews,parseClubNews,namesPerson,VERL_PLACE,sourceSince,mergeNews,sameTopic,newsCategory,collectNews} from '../news-source.mjs';

const CITY_LIST=`<div class="swiper-slide"><a class="newscard" href="/aktuelles/rathaus-vom-24-dezember-bis-zum-3-januar-geschlossen.html"><div class="newscard-head"><img alt="Schild"/></div><div class="newscard-body"><h3 class="newscard-text h3">Rathaus vom 24. Dezember bis zum 3. Januar geschlossen</h3><div class="more"><span>weiterlesen</span></div></div></a></div>
<div class="swiper-slide"><a class="newscard" href="/aktuelles/neue-ampel-an-der-hauptstrasse.html"><div class="newscard-body"><h3 class="newscard-text h3">Neue Ampel an der Hauptstra&szlig;e</h3></div></a></div>
<a class="newscard" href="https://example.org/fremd.html"><h3 class="newscard-text">Fremd</h3></a>`;
const CITY_DETAIL=`<article><time itemprop="datePublished" class="mb-3" datetime="2026-12-09"> 09.12.2026 </time><p>Text der Stadt</p></article>`;
const LIBRARY=`<ul><li class="listEntry listEntryObject-news"><a class="listEntryInner" href="/de/aktuelles/meldungen/weihnachts-schliesszeit.php"><div class="listEntryText"><div class="listEntryDate">10.12.2026</div> <div class="listEntryTitle">Weihnachtszeit = Open Library-Zeit</div><div class="listEntryDescription">Fremder Anrisstext</div></div></a></li>
<li class="listEntry"><a href="/de/service/kontakt.php"><div class="listEntryDate">01.01.2026</div><div class="listEntryTitle">Kein Nachrichtenlink</div></a></li></ul>`;
const RSS=`<rss><channel><title>TV Verl</title><item><title>Treffnix Verl &#8211; 2.Saisonsieg</title><link>https://tv-verl.de/treffnix-verl-2-saisonsieg/</link><pubDate>Mon, 07 Dec 2026 23:30:00 +0000</pubDate><description><![CDATA[Fremder Text]]></description></item><item><title>Ohne Datum</title><link>https://tv-verl.de/x/</link></item></channel></rss>`;

test('Stadt Verl: news cards give title and absolute link; foreign links are ignored',()=>{
 assert.deepEqual(parseCityNewsList(CITY_LIST),[
  {title:'Rathaus vom 24. Dezember bis zum 3. Januar geschlossen',url:'https://www.verl.de/aktuelles/rathaus-vom-24-dezember-bis-zum-3-januar-geschlossen.html'},
  {title:'Neue Ampel an der Hauptstraße',url:'https://www.verl.de/aktuelles/neue-ampel-an-der-hauptstrasse.html'}]);
 assert.equal(parseCityNewsDate(CITY_DETAIL),'2026-12-09');
 assert.equal(parseCityNewsDate('<p>kein Datum</p>'),null);
});

test('Bibliothek and TV Verl: only dated news entries, RSS date in Verl time, entities decoded, no teaser text',()=>{
 assert.deepEqual(parseLibraryNews(LIBRARY),[{title:'Weihnachtszeit = Open Library-Zeit',url:'https://www.bibliothek.verl.de/de/aktuelles/meldungen/weihnachts-schliesszeit.php',publishedAt:'2026-12-10'}]);
 assert.deepEqual(parseRSS(RSS),[{title:'Treffnix Verl – 2.Saisonsieg',url:'https://tv-verl.de/treffnix-verl-2-saisonsieg/',publishedAt:'2026-12-08'}]);
});

const existing=[
 {id:'verl-ehrennadeln-20261208',title:'Verl würdigt Ehrenamtliche mit Ehrennadeln und Heimatpreisen',category:'Stadtleben',source:'Die Glocke',sourceURL:'https://example.org/a',publishedAt:'2026-12-08',checkedAt:'2026-12-08T10:00:00Z',kind:'source-link',summary:'s',paragraphs:['s']},
 {id:'verl-rathaus-20261209',title:'Rathaus und Bürgerservice machen Weihnachtspause',category:'Rathaus',source:'Stadt Verl',sourceURL:'https://www.verl.de/aktuelles/rathaus-vom-24-dezember-bis-zum-3-januar-geschlossen.html',publishedAt:'2026-12-09',checkedAt:'2026-12-09T10:00:00Z',kind:'source-link',summary:'s',paragraphs:['s']},
];
const now=new Date('2026-12-17T13:00:00Z');
const row=(title,publishedAt,url,source='Stadt Verl',prefix='verl')=>({title,publishedAt,url,source,prefix});

test('merge: adds new reports with link-only summary, never drops or rewrites existing ones',()=>{
 const {articles,added}=mergeNews(existing,[row('Neue Ampel an der Hauptstraße','2026-12-16','https://www.verl.de/aktuelles/neue-ampel-an-der-hauptstrasse.html')],now);
 assert.equal(added.length,1);
 assert.deepEqual(added[0],{id:'verl-neue-ampel-an-der-hauptstrasse-20261216',title:'Neue Ampel an der Hauptstraße',category:'Verkehr',source:'Stadt Verl',sourceURL:'https://www.verl.de/aktuelles/neue-ampel-an-der-hauptstrasse.html',publishedAt:'2026-12-16',checkedAt:'2026-12-17T13:00:00.000Z',kind:'source-link',summary:'Weitere Informationen stehen beim verlinkten Anbieter.',paragraphs:['Weitere Informationen stehen beim verlinkten Anbieter.']});
 assert.equal(articles[0].id,added[0].id,'newest first');
 for(const a of existing)assert.deepEqual(articles.find(x=>x.id===a.id),a);
 assert.equal(articles.length,existing.length+1);
});

test('merge: skips known links, the same topic from another source, sensitive topics, old, future and pre-window reports',()=>{
 const found=[
  row('Rathaus vom 24. Dezember bis zum 3. Januar geschlossen','2026-12-09','https://www.verl.de/aktuelles/rathaus-vom-24-dezember-bis-zum-3-januar-geschlossen.html/'),
  row('Feierstunde zur Überreichung der Ehrennadeln und Heimat-Preise','2026-12-08','https://www.verl.de/aktuelles/feierstunde.html'),
  row('Verkehrsunfall an der Paderborner Straße','2026-12-16','https://www.verl.de/aktuelles/unfall.html'),
  row('Alte Meldung','2026-10-01','https://www.verl.de/aktuelles/alt.html'),
  row('Meldung aus der Zukunft','2027-03-01','https://www.verl.de/aktuelles/zukunft.html'),
  row('Vor dem Prüfzeitraum','2026-12-10','https://www.verl.de/aktuelles/vorher.html'),
 ];
 const {added}=mergeNews(existing,found,now,'2026-12-12');
 assert.deepEqual(added,[]);
});

test('merge: preview and result of the same match from one source are both kept',()=>{
 const tv=[{id:'tv-vorbericht',title:'Handballerinnen des TV Verl spielen im Kreisduell bei Union Halle',category:'Sport',source:'TV Verl',sourceURL:'https://tv-verl.de/vorbericht/',publishedAt:'2026-12-13',checkedAt:'2026-12-13T10:00:00Z',kind:'source-link',summary:'s',paragraphs:['s']}];
 const {added}=mergeNews(tv,[row('TV Verl verliert das Handball-Kreisduell bei Union 92 Halle','2026-12-14','https://tv-verl.de/bericht/','TV Verl','tv')],now,'2026-12-12');
 assert.equal(added.length,1);
 assert.equal(sameTopic(tv[0],{title:'TV Verl verliert das Handball-Kreisduell bei Union 92 Halle',publishedAt:'2026-12-14'}),true,'another source reporting this would be skipped');
});

test('topic matching and categories',()=>{
 assert.equal(sameTopic({title:'Feierstunde zur Überreichung der Ehrennadeln und Heimat-Preise',publishedAt:'2026-12-08'},existing[0]),true);
 assert.equal(sameTopic({title:'SC Verl gewinnt gegen Ingolstadt',publishedAt:'2026-12-08'},{title:'SC Verl verliert gegen Essen',publishedAt:'2026-12-08'}),false);
 assert.equal(sameTopic({title:'Ehrennadeln und Heimatpreise verliehen',publishedAt:'2026-12-20'},existing[0]),false,'more than three days apart');
 assert.equal(sameTopic({title:'FC Kaunitz holt einen Punkt in Herford',publishedAt:'2026-11-29'},{title:'SC Verl holt in Münster einen Punkt',publishedAt:'2026-11-28'}),false,'generic match words do not count');
 assert.equal(sameTopic({title:'Verkehrsausschuss berät über Lkw-Durchfahrt in der Hauptstraße',publishedAt:'2026-11-25'},{title:'Verkehrsausschuss berät über den Ausbau des Schnepfenwegs',publishedAt:'2026-11-25'}),false,'one committee, two topics');
 assert.equal(newsCategory('Neuer Geh- und Radweg an der K 42','Stadt Verl'),'Verkehr');
 // Eine Adresse im Titel ist kein Verkehrsthema; „Straße“ als eigenes Wort, Straßensperrung oder Kreisstraße schon.
 assert.equal(newsCategory('Beratungszentrum an der Hauptstraße 15: Viele Angebote unter einem Dach','Stadt Verl'),'Rathaus');
 assert.equal(newsCategory('Sende regt Querungshilfe an der Sender Straße an','Stadt Verl'),'Verkehr');
 assert.equal(newsCategory('Kreisstraßenprogramm 2027: Verler Abschnitt als Alternative aufgeführt','Stadt Verl'),'Verkehr');
 assert.equal(newsCategory('Straßensperrung am Wachtelweg','Stadt Verl'),'Verkehr');
 assert.equal(newsCategory('Spielenachmittag im Hallenbad','Stadt Verl'),'Familie');
 assert.equal(newsCategory('Treffnix Verl – 2.Saisonsieg','TV Verl'),'Sport');
 assert.equal(newsCategory('Weihnachtsgruß des Bürgermeisters','Stadt Verl'),'Rathaus');
 assert.equal(newsCategory('Neue Musik zum Ausleihen','Bibliothek Verl'),'Stadtleben');
});

const RADIO=`<div class="news-list-view localNews"><div class="article local articletype-0" itemscope="itemscope"><div class="header"><span class="news-list-date"><time itemprop="datePublished" datetime="2026-12-21"> 21.12.2026 </time></span><h3><a itemprop="url" title="SC Verl überwintert" href="/nachrichten/kreis-guetersloh/sc-verl-ueberwintert-auf-nichtabstiegsplatz.html"><span itemprop="headline">SC Verl überwintert auf Nichtabstiegsplatz</span></a></h3></div></div>
<div class="article local articletype-0"><div class="header"><time itemprop="datePublished" datetime="2026-12-21">21.12.2026</time><h3><a itemprop="url" href="/nachrichten/kreis-guetersloh/rietberg-neue-bruecke.html"><span itemprop="headline">Rietberg bekommt eine neue Brücke</span></a></h3></div></div>
<div class="article local articletype-0"><div class="header"><h3><a itemprop="url" href="/nachrichten/kreis-guetersloh/ohne-datum.html"><span itemprop="headline">Verl ohne Datum</span></a></h3></div></div></div>`;
const CLUB=`<div class="swiper-slide"><a class="article-teaser" aria-label="Spielbericht vom 20.12.2026: Torreicher Heimsieg zum Jahresabschluss - Fremder Anrisstext" href="/spielbericht/117813/torreicher-heimsieg-zum-jahresabschluss"><img alt=""/><div class="text-box"><h3 class="Lf3j6a_title article-teaser-title">Torreicher Heimsieg zum Jahresabschluss</h3><div class="article-meta"><span class="teaser-type-date">Spielbericht vom 20.12.2026</span></div></div></a></div>
<a class="article-teaser" aria-label="Spielankündigung vom 18.12.2026: Matchfacts #SCVHAV - Text" href="/vorbericht/117632/matchfacts-scvhav"><h3 class="article-teaser-title">Matchfacts #SCVHAV</h3><span class="teaser-type-date">Spielankündigung vom 18.12.2026</span></a>
<a class="article-teaser" href="/artikel/117451/mihra-wird-neuer-partner-des-sportclub-verl"><h3 class="article-teaser-title">MIHRA wird neuer Partner des Sportclub Verl</h3><span class="teaser-type-date">Artikel vom 16.12.2026</span></a>
<a class="article-teaser" href="https://shop.example.org/artikel/1/x"><h3 class="article-teaser-title">Fremder Shop</h3><span class="teaser-type-date">Artikel vom 16.12.2026</span></a>`;
const GLOCKE=`<?xml version="1.0" encoding="UTF-8" ?><rss version="2.0"><channel><title>Glocke online</title>
<item><title>Polarexpress lässt in Verl viele Kinderaugen leuchten</title><link>
  https://www.die-glocke.de/kreis-guetersloh/verl/artikel/polarexpress-laesst-in-verl-viele-kinderaugen-leuchten-1797851421
 </link><description>Fremder Anrisstext</description><pubDate>Mon, 21 Dec 2026 13:47:00 +0100</pubDate></item>
<item><title>Einbrecher schlitzen Plane von Weihnachtsmarktstand in Verl auf</title><link>https://www.die-glocke.de/kreis-guetersloh/verl/artikel/einbrecher-1</link><pubDate>Mon, 21 Dec 2026 12:02:00 +0100</pubDate></item>
<item><title>Gerda Ackermann spendet Verler Taler-Hauptgewinn an Warenkorb der Caritas</title><link>https://www.die-glocke.de/kreis-guetersloh/verl/artikel/spende-1</link><pubDate>Thu, 17 Dec 2026 18:00:00 +0100</pubDate></item>
</channel></rss>`;

test('Radio Gütersloh: dated headlines only; only titles that name Verl or a Verl district are taken',()=>{
 const rows=parseRadioNews(RADIO);
 assert.deepEqual(rows,[
  {title:'SC Verl überwintert auf Nichtabstiegsplatz',url:'https://www.radioguetersloh.de/nachrichten/kreis-guetersloh/sc-verl-ueberwintert-auf-nichtabstiegsplatz.html',publishedAt:'2026-12-21'},
  {title:'Rietberg bekommt eine neue Brücke',url:'https://www.radioguetersloh.de/nachrichten/kreis-guetersloh/rietberg-neue-bruecke.html',publishedAt:'2026-12-21'},
 ]);
 assert.deepEqual(rows.filter(r=>VERL_PLACE.test(r.title)).map(r=>r.title),['SC Verl überwintert auf Nichtabstiegsplatz']);
 for(const t of ['Verler Weihnachtstreff','Kaunitzer Geschichtspfad','Neues aus Sürenheide','Bornholte feiert'])assert.ok(VERL_PLACE.test(t),t);
 for(const t of ['Verlag stellt Buch vor','Straße wird verlegt','Spiel verloren','Vertrag verlängert'])assert.ok(!VERL_PLACE.test(t),t);
});

test('SC Verl: dated teasers with own title and club link; match facts and foreign links are left out, no teaser text',()=>{
 assert.deepEqual(parseClubNews(CLUB),[
  {title:'Torreicher Heimsieg zum Jahresabschluss',url:'https://www.sportclub-verl.de/spielbericht/117813/torreicher-heimsieg-zum-jahresabschluss',publishedAt:'2026-12-20'},
  {title:'MIHRA wird neuer Partner des Sportclub Verl',url:'https://www.sportclub-verl.de/artikel/117451/mihra-wird-neuer-partner-des-sportclub-verl',publishedAt:'2026-12-16'},
 ]);
});

test('Die Glocke: Verl feed gives title, link and Verl date; reports about crimes or naming private persons are not taken over',()=>{
 const rows=parseRSS(GLOCKE);
 assert.equal(rows[0].url,'https://www.die-glocke.de/kreis-guetersloh/verl/artikel/polarexpress-laesst-in-verl-viele-kinderaugen-leuchten-1797851421');
 assert.equal(rows[0].publishedAt,'2026-12-21');
 const found=rows.map(r=>({...r,source:'Die Glocke',prefix:'glocke'}));
 const {added}=mergeNews([],found,new Date('2026-12-21T14:00:00Z'));
 assert.deepEqual(added.map(a=>[a.title,a.category,a.kind,a.summary]),[['Polarexpress lässt in Verl viele Kinderaugen leuchten','Familie','source-link','Weitere Informationen stehen beim verlinkten Anbieter.']]);
 assert.ok(!JSON.stringify(added).includes('Fremder Anrisstext'));
});

test('names of persons: common first names and a role followed by a name; saints in place names do not count',()=>{
 for(const t of ['Gerda Ackermann spendet Verler Taler-Hauptgewinn','Sparkasse in Verl gratuliert Marcus Hano zum Gewinn','Kaunitzer Zahnarzt Hennig und Zahntechniker Bokel hören auf','Familie Meier eröffnet Café','Franz-Josef Beispiel wird geehrt'])assert.equal(namesPerson(t),true,t);
 for(const t of ['Grundschule St. Georg feiert Jubiläum','Sankt Elisabeth Hospital erweitert Notaufnahme','Mit unserem Kapitän in die Zukunft','Bürgermeister lädt zum Neujahrsempfang','Familienzentrum Verl lädt ein','Trainer des SC Verl verlängert','Polarexpress lässt in Verl viele Kinderaugen leuchten'])assert.equal(namesPerson(t),false,t);
});

test('window per source: from the last successful check minus two days; a new source starts with seven days',()=>{
 const now=new Date('2026-12-21T14:00:00Z'),digest={sources:[{id:'stadt',status:'ok',checkedAt:'2026-12-21T13:00:00Z'},{id:'tv',status:'error',checkedAt:'2026-12-15T08:00:00Z'},{id:'radio',status:'error'}]};
 assert.equal(sourceSince(digest,'stadt',now),'2026-12-19');
 assert.equal(sourceSince(digest,'tv',now),'2026-12-13');
 assert.equal(sourceSince(digest,'radio',now),'2026-12-14');
 assert.equal(sourceSince(digest,'glocke',now),'2026-12-14');
 assert.equal(sourceSince(null,'glocke',now),'2026-12-14');
});

test('collect: one failing source does not stop the others; known city links are not fetched again',async()=>{
 const calls=[];
 const getText=async url=>{calls.push(url);if(url.includes('bibliothek'))throw Error('HTTP 503');if(url.endsWith('aktuelles.html'))return CITY_LIST;if(url.includes('/aktuelles/'))return CITY_DETAIL;if(url.includes('radioguetersloh'))return RADIO;if(url.includes('sportclub-verl'))return CLUB;if(url.includes('die-glocke'))return GLOCKE;return RSS;};
 const known=new Set(['https://www.verl.de/aktuelles/rathaus-vom-24-dezember-bis-zum-3-januar-geschlossen.html']);
 const {rows,statuses}=await collectNews(getText,known);
 assert.deepEqual(statuses.map(s=>s.id+':'+s.status),['stadt:ok','bibliothek:error','tv:ok','glocke:ok','radio:ok','scverl:ok']);
 assert.ok(!calls.includes('https://www.verl.de/aktuelles/rathaus-vom-24-dezember-bis-zum-3-januar-geschlossen.html'));
 assert.deepEqual(rows.map(r=>r.sourceId+':'+r.source+':'+r.title),[
  'stadt:Stadt Verl:Neue Ampel an der Hauptstraße','tv:TV Verl:Treffnix Verl – 2.Saisonsieg',
  'glocke:Die Glocke:Polarexpress lässt in Verl viele Kinderaugen leuchten','glocke:Die Glocke:Einbrecher schlitzen Plane von Weihnachtsmarktstand in Verl auf','glocke:Die Glocke:Gerda Ackermann spendet Verler Taler-Hauptgewinn an Warenkorb der Caritas',
  'radio:Radio Gütersloh:SC Verl überwintert auf Nichtabstiegsplatz',
  'scverl:SC Verl:Torreicher Heimsieg zum Jahresabschluss','scverl:SC Verl:MIHRA wird neuer Partner des Sportclub Verl',
 ]);
 assert.equal(newsCategory('SC Verl überwintert auf Nichtabstiegsplatz','Radio Gütersloh'),'Sport');
 assert.equal(newsCategory('MIHRA wird neuer Partner des Sportclub Verl','SC Verl'),'Sport');
 assert.equal(newsCategory('Evim’s in Verl plant Imbiss mit Lieferdienst an der Gütersloher Straße','Die Glocke'),'Stadtleben');
});

test('Stadt Verl: text teasers below the carousel count as news too',()=>{
 const html='<ul><li class="teasertext-item"><div class="teasertext-text"><h4 class="h3"><a href="/aktuelles/wochenmarkt-zweimal-dienstags-statt-freitags.html">Wochenmarkt zweimal dienstags</a></h4><p><a class="underline" href="/aktuelles/wochenmarkt-zweimal-dienstags-statt-freitags.html">weiterlesen</a></p></div></li></ul>';
 assert.deepEqual(parseCityNewsList(html),[{title:'Wochenmarkt zweimal dienstags',url:'https://www.verl.de/aktuelles/wochenmarkt-zweimal-dienstags-statt-freitags.html'}]);
});
