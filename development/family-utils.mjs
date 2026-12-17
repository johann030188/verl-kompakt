import {matchesSearch,displayText,appLocale} from './language.mjs';
export const FAMILY_DAYS=['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'];
export const FAMILY_AGES=Array.from({length:18},(_,i)=>i);
export const YOUNG_TITLE=/Vorschul|Kindergarten|Krabbel|\bBaby(?!sitter)|Eltern.?Kind/i;
// Age range of an offer: published minimum/maximum first, then school group or class range, never guessed beyond that.
export function offerAgeRange(offer){
 if(offer.minAge!=null||offer.maxAge!=null)return [offer.minAge??0,offer.maxAge??17];
 const label=offer.ageLabel||'';let m;
 if(/jeden Alters|alle Altersgruppen|alle Altersstufen/i.test(label))return [0,17];
 if((m=label.match(/(\d{1,2})\.\s*(?:bis|[–-])\s*(\d{1,2})\.\s*Klasse/i)))return [+m[1]+5,+m[2]+6];
 if(offer.schoolGroup==='primary'||/Grundschul/i.test(label))return [6,10];
 if(YOUNG_TITLE.test(offer.title||''))return [0,6];
 return null;
}
export function fitsAge(offer,age){
 if(!Number.isFinite(age)||age<0||age>17)return false;
 const range=offerAgeRange(offer);return !!range&&age>=range[0]&&age<=range[1];
}
// Reads the locally stored family profile. Older versions stored {age1,age2}; that choice is kept.
export function readFamilyProfile(raw){
 try{const p=typeof raw==='string'?JSON.parse(raw):raw;if(!p||typeof p!=='object')return [];
  const list=Array.isArray(p.ages)?p.ages:[p.age1,p.age2];
  return [...new Set(list.map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<=17))].slice(0,4);
 }catch{return []}
}
export function matchesAges(offer,ages=[],ageMode='either'){
 if(!ages.length)return true;
 if(String(ageMode).startsWith('age:')){const n=+String(ageMode).slice(4);return ages.includes(n)?fitsAge(offer,n):ages.some(a=>fitsAge(offer,a));}
 return ageMode==='all'?ages.every(a=>fitsAge(offer,a)):ages.some(a=>fitsAge(offer,a));
}
export function currentOffer(offer,today){
 if(offer.canceled)return false;
 if(offer.endDate)return offer.endDate>=today;
 if(offer.sessions===1&&offer.startDate)return offer.startDate>=today;
 if(offer.startDate&&offer.startDate<today){const days=(Date.parse(today+'T12:00:00Z')-Date.parse(offer.startDate+'T12:00:00Z'))/86400000;return days<90;}
 return true;
}
export function filterOffers(offers,{ages=[],ageMode='either',provider='Alle',category='Alle',weekday='Alle',availability='Alle',query='',today='',gender='all'}={}){
 const q=query.toLocaleLowerCase('de');return offers.filter(o=>currentOffer(o,today)&&
 matchesAges(o,ages,ageMode)&&
 (provider==='Alle'||o.provider===provider)&&(category==='Alle'||o.category===category)&&(weekday==='Alle'||o.weekday===weekday||o.weekly?.some(w=>w.weekday===weekday))&&
 (availability==='Alle'||availability==='new'&&(o.kind==='regular-sport'||o.startDate&&o.startDate>=today)&&!['waitlist','full','canceled'].includes(o.bookingStatus))&&
 (gender==='all'||o.gender!==(gender==='girls'?'boys':'girls'))&&(!q||matchesSearch(query,o.title+' '+(o.provider||'')+' '+(o.category||'')+' '+(o.ageLabel||'')))
 ).sort((a,b)=>{const ongoingA=a.startDate&&a.startDate<today,ongoingB=b.startDate&&b.startDate<today;return Number(ongoingA)-Number(ongoingB)||(a.startDate||'9999').localeCompare(b.startDate||'9999')||a.title.localeCompare(b.title,'de')});
}
export function familyCalendar(data,today,ages=[]){
 const olderOnly=ages.length>0&&ages.every(a=>a>6);
 const dates=[...(data.schoolHolidays?.items||[]),...(data.familyRegistration?.items||[])];
 for(const o of [...(data.droste?.offers||[]),...(data.tvKids?.offers||[...(data.tvSports?.offers||[]),...(data.tvCourses?.offers||[])])]){if(!o.startDate||o.startDate<today||!currentOffer(o,today)||!offerAgeRange(o))continue;dates.push({id:'course-'+o.id,title:o.title,date:o.startDate,endDate:o.sessions===1?o.startDate:o.endDate||o.startDate,type:'Kinderangebot',time:o.time,source:o.provider,sourceURL:o.sourceURL,checkedAt:o.checkedAt,note:o.sessions>1?'Kursstart · weitere Termine beim Anbieter prüfen':o.note||'',offer:o});}
 for(const e of data.events||[]){if(e.category==='Familie'&&e.date>=today&&!(olderOnly&&YOUNG_TITLE.test(e.title||'')))dates.push({...e,type:'Familientermin',source:'Stadt Verl',sourceURL:e.url,endDate:e.date});}
 return dates.filter(d=>(d.endDate||d.date)>=today).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')));
}
export function downloadFamilyCalendar(items){
 const escape=s=>String(s||'').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Verl kompakt//Familienkalender//DE','CALSCALE:GREGORIAN','X-WR-CALNAME:'+(appLocale()==='ru-RU'?'Семейный календарь Верля':'Verl Familienkalender')];
 for(const e of items){const next=new Date((e.endDate||e.date)+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+1);lines.push('BEGIN:VEVENT','UID:'+escape(e.id)+'@verl-kompakt','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z'),'DTSTART;VALUE=DATE:'+e.date.replaceAll('-',''),'DTEND;VALUE=DATE:'+next.toISOString().slice(0,10).replaceAll('-',''),'SUMMARY:'+escape(displayText(e.title)),'DESCRIPTION:'+escape([e.time?(appLocale()==='ru-RU'?'Время: ':'Uhrzeit: ')+e.time:'',displayText(e.note),(appLocale()==='ru-RU'?'Источник: ':'Quelle: ')+e.sourceURL].filter(Boolean).join('\n')),'URL:'+e.sourceURL,'END:VEVENT');}
 lines.push('END:VCALENDAR');const a=document.createElement('a'),u=URL.createObjectURL(new Blob([lines.join('\r\n')+'\r\n'],{type:'text/calendar;charset=utf-8'}));a.href=u;a.download='Verl-Familienkalender.ics';a.click();setTimeout(()=>URL.revokeObjectURL(u),30000);
}
// A course with a published start date can go into the calendar as its first session. Later sessions are not
// generated: holidays and breaks are not confirmed. The time is used only when the published weekly slot falls
// on the start date's weekday.
export function courseStartEvent(offer,today){
 if(!offer||!/^\d{4}-\d{2}-\d{2}$/.test(offer.startDate||'')||offer.startDate<today||['canceled','full'].includes(offer.bookingStatus))return null;
 const weekday=FAMILY_DAYS[(new Date(offer.startDate+'T12:00:00Z').getUTCDay()+6)%7],slots=Array.isArray(offer.weekly)?offer.weekly:[];
 const slot=slots.length===1&&slots[0].weekday===weekday?slots[0]:(!slots.length&&offer.weekday===weekday&&offer.from?offer:null);
 return {id:offer.id+'-start',title:offer.title+' – Kursstart',date:offer.startDate,time:slot?.from||'',endTime:slot?.to||'',location:slot?.location||offer.location||'',url:offer.sourceURL,sourceURL:offer.sourceURL,source:offer.provider};
}
