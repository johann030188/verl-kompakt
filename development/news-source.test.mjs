import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCityNewsList,parseCityNewsDate,parseLibraryNews,parseRSS,mergeNews,sameTopic,newsCategory,collectNews} from '../news-source.mjs';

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

test('collect: one failing source does not stop the others; known city links are not fetched again',async()=>{
 const calls=[];
 const getText=async url=>{calls.push(url);if(url.includes('bibliothek'))throw Error('HTTP 503');if(url.endsWith('aktuelles.html'))return CITY_LIST;if(url.includes('/aktuelles/'))return CITY_DETAIL;return RSS;};
 const known=new Set(['https://www.verl.de/aktuelles/rathaus-vom-24-dezember-bis-zum-3-januar-geschlossen.html']);
 const {rows,statuses}=await collectNews(getText,known);
 assert.deepEqual(statuses.map(s=>s.id+':'+s.status),['stadt:ok','bibliothek:error','tv:ok']);
 assert.ok(!calls.includes('https://www.verl.de/aktuelles/rathaus-vom-24-dezember-bis-zum-3-januar-geschlossen.html'));
 assert.deepEqual(rows.map(r=>r.source+':'+r.title),['Stadt Verl:Neue Ampel an der Hauptstraße','TV Verl:Treffnix Verl – 2.Saisonsieg']);
});
