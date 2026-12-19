import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LANGUAGES,languageInfo,isLanguage,setLanguage,setTranslations,currentLanguage,appLocale,countText,translateText,displayText,matchesSearch} from './language.mjs';

const root=new URL('../',import.meta.url);
const pack=lang=>JSON.parse(readFileSync(new URL(`ui-${lang}.json`,root),'utf8'));
const use=(lang,dict)=>{setLanguage(lang);setTranslations(dict??(lang==='de'?{}:pack(lang)));};

test('registry: German default, Russian complete, Turkish and Arabic marked as preview, Arabic right-to-left',()=>{
 assert.deepEqual(LANGUAGES.map(l=>l.code),['de','ru','en','tr','ar']);
 assert.equal(languageInfo('xx').code,'de');
 assert.equal(isLanguage('ar'),true);assert.equal(isLanguage('syc'),false,'Aramaic is not offered without native-speaker review');
 assert.equal(languageInfo('ar').dir,'rtl');
 for(const code of ['de','ru','en','tr'])assert.equal(languageInfo(code).dir,'ltr');
 assert.equal(languageInfo('tr').preview,true);assert.equal(languageInfo('ar').preview,true);
 assert.ok(!languageInfo('ru').preview&&!languageInfo('en').preview);
 setLanguage('nonsense');assert.equal(currentLanguage(),'de');
});

test('reviewed interface packs share German keys and contain no empty core labels',()=>{
 for(const lang of ['en','tr','ar']){
  const d=pack(lang);
  assert.ok(Object.keys(d).length>=900,lang+' pack is complete enough');
  for(const [k,v] of Object.entries(d)){assert.equal(typeof v,'string');assert.ok(v.trim(),`${lang}: empty value for ${k}`);}
  for(const key of ['Start','News','Termine','Familie','Service','Mehr','Zurück','Suche zurücksetzen','Keine passenden Inhalte gefunden.','Wann möchtest du erinnert werden?'])
   assert.ok(d[key]&&(d[key]!==key||key==='News'&&lang==='en'),`${lang}: missing ${key}`);
 }
 const keys=lang=>Object.keys(pack(lang)).sort().join('\n');
 assert.equal(keys('tr'),keys('en'),'Turkish covers the same interface texts as English');
 assert.equal(keys('ar'),keys('en'),'Arabic covers the same interface texts as English');
});

test('Arabic packs contain Arabic script and keep numbers as written',()=>{
 const ar=pack('ar');
 assert.match(ar['Zurück'],/[\u0600-\u06FF]/);
 assert.match(ar['1 Stunde vorher'],/1|واحدة/);
 assert.match(ar['30 Minuten vorher'],/30/);
});

test('English, Turkish and Arabic rules: age ranges, counts, dates and prefixes',()=>{
 use('en');
 assert.equal(translateText('3–6 Jahre'),'3–6 years');
 assert.equal(translateText('1 Jahr'),'1 year');
 assert.equal(countText(1,'events'),'1 event');assert.equal(countText(4,'results'),'4 results');
 assert.equal(translateText('17. Dezember 2026'),'17 December 2026');
 assert.equal(translateText('Teilen: Zurück'),'Share: Back');
 assert.equal(translateText('SC Verl gegen Rot-Weiss Essen'),'SC Verl – Rot-Weiss Essen');
 assert.equal(translateText('Keine Nachrichten gegen Mitternacht verfügbar, sagt die Stadt'),'Keine Nachrichten gegen Mitternacht verfügbar, sagt die Stadt','sentences with „gegen“ stay untouched');
 assert.equal(appLocale(),'en-GB');
 use('tr');
 assert.equal(countText(12,'events'),'12 etkinlik','Turkish uses the singular after numbers');
 assert.equal(translateText('Termine'),'Takvim');
 assert.equal(appLocale(),'tr-TR');
 use('ar');
 assert.equal(countText(5,'offers'),'العروض: 5');
 assert.match(translateText('Zurück'),/[\u0600-\u06FF]/);
 assert.equal(translateText('17. Dezember 2026'),new Date(Date.UTC(2026,11,17,12)).toLocaleDateString('ar-u-nu-latn',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'}));
 assert.doesNotMatch(translateText('17. Dezember 2026'),/[\u0660-\u0669]/,'Western digits for dates');
});

test('unknown content stays German instead of being invented; German mode is untouched',()=>{
 use('en');
 assert.equal(translateText('Ganz neuer Satz ohne Übersetzung.'),'Ganz neuer Satz ohne Übersetzung.');
 use('de');
 assert.equal(displayText('Termine'),'Termine');assert.equal(countText(2,'events'),'2 Termine');
});

test('Russian behaviour is unchanged by the new languages',()=>{
 use('ru');
 assert.equal(countText(5,'events'),'5 мероприятий');
 assert.equal(countText(2,'results'),'2 результата');
 assert.equal(translateText('3 Jahre'),'3 года');
 assert.equal(appLocale(),'ru-RU');
});

test('search in another language still finds German content and Turkish/Arabic queries do not crash',()=>{
 use('tr');
 assert.equal(matchesSearch('Bibliothek','Stadtbibliothek Verl'),true);
 assert.equal(matchesSearch('İSTASYON','istasyon'),true,'Turkish dotted capital I is lower-cased correctly');
 use('ar');
 assert.equal(matchesSearch('مكتبة','مكتبة فيرل'),true);
 use('de');
});

test('reviewed Russian Christmas event title overrides machine mistranslation',()=>{
 const title='Verler Weihnachtstreff';
 const discovery=JSON.parse(readFileSync(new URL('./discovery-ru.json',import.meta.url),'utf8'));
 use('ru',{[title]:'Сочельник',...pack('ru'),...discovery});
 assert.equal(translateText(title),'Verler Weihnachtstreff (рождественская встреча в Верле)');
 assert.equal(translateText('Heiligabend'),'Сочельник');
 use('de');
 assert.equal(translateText(title),title);
});
