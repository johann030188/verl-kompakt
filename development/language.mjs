import {searchScore} from './search-utils.mjs';
// Supported interface languages. German is the original. "preview" marks languages whose texts
// have not yet been checked by a native speaker; the switcher says so.
export const LANGUAGES=[
 {code:'de',name:'Deutsch',locale:'de-DE',dir:'ltr',title:'Verl kompakt – Deine Stadt. Dein Überblick.'},
 {code:'ru',name:'Русский',locale:'ru-RU',dir:'ltr',title:'Verl kompakt — Всё о вашем городе'},
 {code:'en',name:'English',locale:'en-GB',dir:'ltr',title:'Verl kompakt – Your town at a glance'},
 {code:'tr',name:'Türkçe',locale:'tr-TR',dir:'ltr',preview:true,title:'Verl kompakt – Şehrin tek bakışta'},
 {code:'ar',name:'العربية',locale:'ar-u-nu-latn',dir:'rtl',preview:true,title:'Verl kompakt – مدينتك في لمحة'},
];
const CODES=LANGUAGES.map(l=>l.code);
export const languageInfo=code=>LANGUAGES.find(l=>l.code===code)||LANGUAGES[0];
export const isLanguage=code=>CODES.includes(code);
let language='de';
let dictionary={};
const clean=s=>String(s??'').replace(/\s+/g,' ').trim();
export function initialLanguage(){try{const q=new URLSearchParams(location.search).get('lang');if(isLanguage(q))return q;const saved=JSON.parse(localStorage.getItem('verl-language')||'null');if(isLanguage(saved))return saved;return navigator.language?.startsWith('ru')?'ru':'de'}catch{return 'de'}}
export function setLanguage(value){language=isLanguage(value)?value:'de';if(typeof document!=='undefined'){const info=languageInfo(language);document.documentElement.lang=language;document.documentElement.dir=info.dir;document.title=info.title;}}
export const currentLanguage=()=>language;
export function appLocale(){return languageInfo(language).locale}
const lowerLocale=()=>language==='ar'?'ar':language;
export function setTranslations(value){dictionary=value||{};}
export const getTranslations=()=>dictionary;
export const displayText=value=>language==='de'?value:translateText(value);
export function translateText(value){return language==='ru'?russianText(value):language==='de'?value:otherText(value);}
const plural=(n,one,few,many)=>{const x=Math.abs(+n);return x%10===1&&x%100!==11?one:x%10>=2&&x%10<=4&&(x%100<12||x%100>14)?few:many};
const COUNT_DE={articles:'Beiträge',offers:'Angebote',results:'Treffer',events:'Termine'};
const COUNT={
 en:{articles:['article','articles'],offers:['offer','offers'],results:['result','results'],events:['event','events']},
 tr:{articles:'haber',offers:'teklif',results:'sonuç',events:'etkinlik'},
 ar:{articles:'المقالات',offers:'العروض',results:'النتائج',events:'الفعاليات'},
};
export function countText(n,kind){
 if(language==='de')return `${n} ${COUNT_DE[kind]||kind}`;
 if(language==='en'){const f=COUNT.en[kind];return f?`${n} ${+n===1?f[0]:f[1]}`:`${n} ${kind}`;}
 if(language==='tr')return `${n} ${COUNT.tr[kind]||kind}`;
 if(language==='ar')return `${COUNT.ar[kind]||kind}: ${n}`;
 const forms={articles:['статья','статьи','статей'],offers:['предложение','предложения','предложений'],results:['результат','результата','результатов'],events:['мероприятие','мероприятия','мероприятий']};return `${n} ${plural(n,...(forms[kind]||[kind,kind,kind]))}`;}
export function russianText(value){
 const s=clean(value);if(!s)return value;
 {let m;if((m=s.match(/^(\d+)\s*[–-]\s*(\d+) Jahre?$/)))return `${m[1]}–${m[2]} лет`;if((m=s.match(/^(\d+) Jahre?$/)))return `${m[1]} ${plural(m[1],'год','года','лет')}`;if((m=s.match(/^Für (\d+) Jahre? bestätigt$/)))return `Подтверждено для возраста ${m[1]} ${plural(m[1],'год','года','лет')}`;}
 if(Object.hasOwn(dictionary,s))return (String(value).match(/^\s*/)?.[0]||'')+dictionary[s]+(String(value).match(/\s*$/)?.[0]||'');
 let m;if((m=s.match(/^(\d+) Jahre$/)))return `${m[1]} ${plural(m[1],'год','года','лет')}`;
 if((m=s.match(/^Nur (\d+) Jahre?$/)))return `Только для возраста ${m[1]} ${plural(m[1],'год','года','лет')}`;
 if((m=s.match(/^(\d+)[–-](\d+) Jahre$/)))return `${m[1]}–${m[2]} лет`;
 if((m=s.match(/^(\d+)\+ Jahre$/)))return `От ${m[1]} лет`;
 if((m=s.match(/^(\d+) oder (\d+) Jahre$/)))return `${m[1]} или ${m[2]} ${plural(m[2],'год','года','лет')}`;
 if((m=s.match(/^Alle (\d+) (Angebote|Termine|Treffer|Meldungen)(?: anzeigen| zeigen)?$/))){const nouns={Angebote:['предложение','предложения','предложений'],Termine:['событие','события','событий'],Treffer:['результат','результата','результатов'],Meldungen:['сообщение','сообщения','сообщений']};return `Показать все: ${m[1]} ${plural(m[1],...nouns[m[2]])}`;}
 if((m=s.match(/^(Merken: |Nicht mehr merken: |Favorit entfernen: |Teilen: )(.+)$/))){const p={'Merken: ':'Сохранить: ','Nicht mehr merken: ':'Удалить из сохранённого: ','Favorit entfernen: ':'Удалить из избранного: ','Teilen: ':'Поделиться: '};return p[m[1]]+russianText(m[2]);}
 if((m=s.match(/^([·•]\s*)?(\d+)\s+Termine$/)))return `${m[1]||''}${m[2]} ${plural(m[2],'занятие','занятия','занятий')}`;
 if((m=s.match(/^Platz (\d+) · (\d+) Punkte · (\d+) Spiele$/)))return `Место ${m[1]} · ${m[2]} ${plural(m[2],'очко','очка','очков')} · ${m[3]} ${plural(m[3],'игра','игры','игр')}`;
 if((m=s.match(/^Historische Informationstafel (.+)$/)))return 'Исторический информационный стенд: '+russianText(m[1]);
 if((m=s.match(/^(.+) groß ansehen$/)))return 'Открыть крупно: '+russianText(m[1]);
 if((m=s.match(/^(.+), mit Veranstaltungen$/)))return m[1]+', есть мероприятия';
 if((m=s.match(/^(Nachrichten zu |Keine Nachrichten zu )„(.+)“$/)))return `${m[1].startsWith('Keine')?'Новостей не найдено':'Новости по запросу'} «${m[2]}»`;
 if((m=s.match(/^Gilt (nicht )?im (Hallenbad|Freibad)\.$/)))return `${m[1]?'Не действует':'Действует'} в ${m[2]==='Hallenbad'?'крытом':'открытом'} бассейне.`;
 if((m=s.match(/^Die Saison (\d{4}) ist seit dem (.+) beendet\. Ein neuer Saisonbeginn ist in diesem Abruf nicht bestätigt\.$/)))return `Сезон ${m[1]} завершён ${m[2]}. Дата начала нового сезона пока не подтверждена.`;
 if((m=s.match(/^(.+) gegen (.+)$/)))return `${m[1]} — ${m[2]}`;
 if(/\d{1,2}:\d{2}\s*Uhr/.test(s))return russianText(s.replace(/(\d{1,2}:\d{2})\s*Uhr/g,'$1'));
 // Translate known fragments in longer dynamic labels without touching numbers or names.
 const parts=s.split(/( · | ·|· |\s+–\s+)/);if(parts.length>1){const result=parts.map(x=>dictionary[clean(x)]||x).join('');if(result!==s)return result;}
 return value;
}
const MONTHS=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const arYears=n=>{n=+n;return n===1?'سنة واحدة':n===2?'سنتان':n>=3&&n<=10?`${n} سنوات`:`${n} سنة`};
const RULES={
 en:{range:(a,b)=>`${a}–${b} years`,years:n=>`${n} ${+n===1?'year':'years'}`,confirmed:n=>`Confirmed for age ${n}`,only:n=>`Age ${n} only`,plus:n=>`${n}+ years`,or:(a,b)=>`${a} or ${b} years`,
  all:(n,k)=>`Show all ${n} ${{Angebote:'offers',Termine:'dates',Treffer:'results',Meldungen:'reports'}[k]}`,prefix:{'Merken: ':'Save: ','Nicht mehr merken: ':'Remove from saved: ','Favorit entfernen: ':'Remove favourite: ','Teilen: ':'Share: ','Anrufen: ':'Call: '},bus:n=>`Bus line ${n}`,
  dates:n=>`${n} ${+n===1?'date':'dates'}`,table:(p,pts,g)=>`Position ${p} · ${pts} points · ${g} games`,board:x=>'Historic information board: '+x,big:x=>'View larger: '+x,withEvents:x=>x+', with events',
  news:(none,q)=>none?`No news for “${q}”`:`News for “${q}”`,pool:(not,indoor)=>`${not?'Not valid':'Valid'} at the ${indoor?'indoor':'outdoor'} pool.`,season:(y,d)=>`The ${y} season ended on ${d}. A new season start has not been confirmed yet.`,from:t=>`from ${t} (closing time unknown)`},
 tr:{range:(a,b)=>`${a}–${b} yaş`,years:n=>`${n} yaş`,confirmed:n=>`${n} yaş için onaylandı`,only:n=>`Yalnızca ${n} yaş`,plus:n=>`${n} yaş ve üzeri`,or:(a,b)=>`${a} veya ${b} yaş`,
  all:(n,k)=>`Tümünü göster: ${n} ${{Angebote:'teklif',Termine:'tarih',Treffer:'sonuç',Meldungen:'bildirim'}[k]}`,prefix:{'Merken: ':'Kaydet: ','Nicht mehr merken: ':'Kaydedilenlerden çıkar: ','Favorit entfernen: ':'Favorilerden çıkar: ','Teilen: ':'Paylaş: ','Anrufen: ':'Ara: '},bus:n=>`${n} numaralı otobüs hattı`,
  dates:n=>`${n} tarih`,table:(p,pts,g)=>`${p}. sıra · ${pts} puan · ${g} maç`,board:x=>'Tarihî bilgi panosu: '+x,big:x=>'Büyük görüntüle: '+x,withEvents:x=>x+', etkinlik var',
  news:(none,q)=>none?`“${q}” ile ilgili haber yok`:`“${q}” ile ilgili haberler`,pool:(not,indoor)=>`${indoor?'Kapalı':'Açık'} yüzme havuzunda geçerli${not?' değil':''}.`,season:(y,d)=>`${y} sezonu ${d} tarihinde sona erdi. Yeni sezonun başlangıcı henüz doğrulanmadı.`,from:t=>`${t} itibarıyla (kapanış saati bilinmiyor)`},
 ar:{range:(a,b)=>`${a}–${b} سنوات`,years:n=>arYears(n),confirmed:n=>`مؤكد لعمر ${n}`,only:n=>`لعمر ${n} فقط`,plus:n=>`من عمر ${n} فما فوق`,or:(a,b)=>`عمر ${a} أو ${b}`,
  all:(n,k)=>`عرض الكل (${n})`,prefix:{'Merken: ':'حفظ: ','Nicht mehr merken: ':'إزالة من المحفوظات: ','Favorit entfernen: ':'إزالة من المفضلة: ','Teilen: ':'مشاركة: ','Anrufen: ':'اتصال: '},bus:n=>`خط الحافلة ${n}`,
  dates:n=>`عدد المواعيد: ${n}`,table:(p,pts,g)=>`المركز ${p} · النقاط ${pts} · المباريات ${g}`,board:x=>'لوحة معلومات تاريخية: '+x,big:x=>'عرض بحجم كبير: '+x,withEvents:x=>x+'، توجد فعاليات',
  news:(none,q)=>none?`لا توجد أخبار عن «${q}»`:`أخبار عن «${q}»`,pool:(not,indoor)=>`${not?'غير صالح':'صالح'} في المسبح ${indoor?'المغلق':'المكشوف'}.`,season:(y,d)=>`انتهى موسم ${y} في ${d}. لم يتم تأكيد بداية موسم جديد بعد.`,from:t=>`من ${t} (وقت الإغلاق غير معروف)`},
};
function lookup(value,s){if(Object.hasOwn(dictionary,s))return (String(value).match(/^\s*/)?.[0]||'')+dictionary[s]+(String(value).match(/\s*$/)?.[0]||'');return null}
// Interface rules for English, Turkish and Arabic. Numbers, names and times are never changed.
export function otherText(value){
 const r=RULES[language];const s=clean(value);if(!s||!r)return value;let m;
 if((m=s.match(/^(\d+)\s*[–-]\s*(\d+) Jahre$/)))return r.range(m[1],m[2]);
 if((m=s.match(/^(\d+) Jahre?$/)))return r.years(m[1]);
 if((m=s.match(/^Für (\d+) Jahre? bestätigt$/)))return r.confirmed(m[1]);
 const hit=lookup(value,s);if(hit!==null)return hit;
 if((m=s.match(/^Nur (\d+) Jahre?$/)))return r.only(m[1]);
 if((m=s.match(/^(\d+)\+ Jahre$/)))return r.plus(m[1]);
 if((m=s.match(/^(\d+) oder (\d+) Jahre$/)))return r.or(m[1],m[2]);
 if((m=s.match(/^Alle (\d+) (Angebote|Termine|Treffer|Meldungen)(?: anzeigen| zeigen)?$/)))return r.all(m[1],m[2]);
 if((m=s.match(/^(Merken: |Nicht mehr merken: |Favorit entfernen: |Teilen: |Anrufen: )(.+)$/)))return r.prefix[m[1]]+otherText(m[2]);
 if((m=s.match(/^Buslinie (\S+)$/)))return r.bus(m[1]);
 if((m=s.match(/^(?:(\d{1,2})\. )?(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)(?: (\d{4}))?$/))){const d=new Date(Date.UTC(+(m[3]||2026),MONTHS.indexOf(m[2]),+(m[1]||1),12));return d.toLocaleDateString(appLocale(),{timeZone:'UTC',...(m[1]?{day:'numeric'}:{}),month:'long',...(m[3]?{year:'numeric'}:{})});}
 if((m=s.match(/^([·•]\s*)?(\d+)\s+Termine$/)))return (m[1]||'')+r.dates(m[2]);
 if((m=s.match(/^Platz (\d+) · (\d+) Punkte · (\d+) Spiele$/)))return r.table(m[1],m[2],m[3]);
 if((m=s.match(/^Historische Informationstafel (.+)$/)))return r.board(otherText(m[1]));
 if((m=s.match(/^(.+) groß ansehen$/)))return r.big(otherText(m[1]));
 if((m=s.match(/^(.+), mit Veranstaltungen$/)))return r.withEvents(m[1]);
 if((m=s.match(/^(Nachrichten zu |Keine Nachrichten zu )„(.+)“$/)))return r.news(m[1].startsWith('Keine'),m[2]);
 if((m=s.match(/^Gilt (nicht )?im (Hallenbad|Freibad)\.$/)))return r.pool(!!m[1],m[2]==='Hallenbad');
 if((m=s.match(/^Die Saison (\d{4}) ist seit dem (.+) beendet\. Ein neuer Saisonbeginn ist in diesem Abruf nicht bestätigt\.$/)))return r.season(m[1],m[2]);
 if((m=s.match(/^ab (\d{1,2}:\d{2}) \(Schlusszeit unbekannt\)$/)))return r.from(m[1]);
 // Match pairings only ("SC Verl gegen Rot-Weiss Essen"), never sentences that merely contain „gegen“.
 if((m=s.match(/^([^:,.!?]{2,40}) gegen ([^:,.!?]{2,40})$/))&&s.split(' ').length<=8)return `${m[1]} – ${m[2]}`;
 if(/\d{1,2}:\d{2}\s*Uhr/.test(s))return otherText(s.replace(/(\d{1,2}:\d{2})\s*Uhr/g,'$1'));
 const parts=s.split(/( · | ·|· |\s+–\s+)/);if(parts.length>1){const result=parts.map(x=>{const c=clean(x);return !c||c===s?x:dictionary[c]||otherText(x)}).join('');if(result!==s)return result;}
 return value;
}
export function matchesSearch(query,text){const q=clean(query).toLocaleLowerCase(lowerLocale());if(!q)return true;const original=String(text||'');if(searchScore(q,original)>0||(language!=='de'&&searchScore(q,translateText(original))>0))return true;return Object.entries(dictionary).some(([de,tr])=>de.length>3&&original.includes(de)&&String(tr).toLocaleLowerCase(lowerLocale()).includes(q));}
const searchAliases=[[/удостоверен.*личност|персоналаусвайс/i,'Personalausweis'],[/загранпаспорт|паспорт/i,'Reisepass'],[/крупногабарит|стар.*мебел/i,'Sperrmüll'],[/вывоз.*мусор|мусор|отход/i,'Abfall'],[/детск.*сад|садик/i,'Kindergarten'],[/продл[её]нк/i,'Offener Ganztag'],[/библиотек/i,'Bibliothek'],[/пропаж|найден.*вещ|бюро.*наход/i,'Fundbüro'],[/регистрац.*адрес|пропис/i,'Anmeldung'],[/свидетельств.*рожден/i,'Geburtsurkunde'],[/запис.*при[её]м/i,'Terminvereinbarung'],[/лист|листв/i,'Gartenabfälle']];
export function citySearchTerm(query){for(const [pattern,value] of searchAliases)if(pattern.test(query))return value;const q=clean(query).toLocaleLowerCase(lowerLocale());for(const [de,tr] of Object.entries(dictionary))if(clean(tr).toLocaleLowerCase(lowerLocale())===q&&de.length<100)return de;return query;}
export function translatedSiteURL(url){const u=new URL('https://translate.google.com/translate');u.searchParams.set('sl','de');const target=language==='de'?'ru':language;u.searchParams.set('tl',target);u.searchParams.set('hl',target);u.searchParams.set('u',url);return u.href;}
export function translateDocument(root=document.body){
 const originalText=new WeakMap(),originalAttributes=new WeakMap();let running=false;
 const skip=el=>!el||el.closest('script,style,textarea,[data-no-translate],.notranslate');
 function apply(){if(running)return;running=true;observer.disconnect();
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let node;while((node=walker.nextNode())){if(skip(node.parentElement))continue;let state=originalText.get(node);if(!state||node.nodeValue!==state.last)state={original:node.nodeValue,last:node.nodeValue};const next=translateText(state.original);if(node.parentElement?.tagName==='OPTION'&&!node.parentElement.hasAttribute('value'))node.parentElement.setAttribute('value',state.original);if(node.nodeValue!==next)node.nodeValue=next;state.last=next;originalText.set(node,state);}
  for(const el of root.querySelectorAll('[placeholder],[aria-label],[title],[alt]')){if(skip(el))continue;const states=originalAttributes.get(el)||{};for(const key of ['placeholder','aria-label','title','alt']){if(!el.hasAttribute(key))continue;const value=el.getAttribute(key);let state=states[key];if(!state||value!==state.last)state={original:value,last:value};const next=translateText(state.original);if(next!==value)el.setAttribute(key,next);state.last=next;states[key]=state;}originalAttributes.set(el,states);}
  observer.observe(root,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','title','alt']});running=false;
 }
 const observer=new MutationObserver(apply);apply();return {apply,stop(){observer.disconnect();}};
}
