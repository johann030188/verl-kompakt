import {SourceCredit} from './SourceReference';
import {appLocale,countText,displayText,citySearchTerm} from './language.mjs';
import React,{useEffect,useRef,useState} from 'react';
import {ArrowUpRight,Landmark,LoaderCircle,Search,ShieldCheck,WifiOff,X} from 'lucide-react';
import {FavoriteButton} from './Favorites';
import {canonicalSearch} from './search-intents.mjs';
import {searchApp} from './app-search.mjs';
import {searchSuggestions} from './suggestions.mjs';
import {rankTopics,normalize,excludedService,officialSearchURL,CITY_PORTAL} from './city-search.mjs';
import IdCardGuide from './IdCardGuide';
import {wantsIdCardGuide} from './id-card.mjs';
import PassportGuide from './PassportGuide';
import {wantsPassportGuide} from './passport-guide.mjs';
const time=(s:string)=>s?new Date(s).toLocaleString(appLocale(),{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'})+' Uhr':'nicht bestätigt';
export default function CitySearch({query,onQuery,data,offline=false,onNews,showExamples=false,includeOfficial=false,showResults=true,favorites=[],onToggleFavorite=()=>{},onSelectApp=()=>{},onSelectCategory=()=>{},today='',onOpenHours}:any){
 const [expanded,setExpanded]=useState(false);
 const input=useRef<HTMLInputElement>(null);
 // Vorschläge erscheinen beim Tippen unter dem Feld; sie bleiben lokal und werden nicht gespeichert.
 const [suggesting,setSuggesting]=useState(false),[picked,setPicked]=useState(-1);
 const suggestions=suggesting?searchSuggestions(query,data,today):[];
 const choose=(s:any)=>{setSuggesting(false);setPicked(-1);input.current?.blur();if(s.type==='category')onSelectCategory(s.group);else onSelectApp(s.record);};
 const onKeys=(e:any)=>{
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){if(!suggestions.length){setSuggesting(true);return;}e.preventDefault();const n=suggestions.length;setPicked(e.key==='ArrowDown'?(picked+1)%n:(picked<=0?n:picked)-1);}
  else if(e.key==='Enter'&&suggestions[picked]){e.preventDefault();choose(suggestions[picked]);}
  else if(e.key==='Escape'&&suggestions.length){e.preventDefault();setSuggesting(false);setPicked(-1);}
 };
 const serviceQuery=citySearchTerm(canonicalSearch(query));
 const excluded=excludedService(query)||excludedService(serviceQuery);
 const searchLabel=includeOfficial?'App-Inhalte und städtische Dienstleistungen durchsuchen':'Verl kompakt durchsuchen';
 const localResults=excluded?[]:searchApp(query,data,today),wantsCity=includeOfficial&&!excluded&&(/ausweis|reisepass|geburt|anmeld|bürger|rathaus|laubbehälter|sperrmüll/i.test(serviceQuery)||localResults.length===0);
 const [localExpanded,setLocalExpanded]=useState(false);
 const active=showResults&&query.trim().length>=2,index=data.citySearch,status=data.statuses?.find((s:any)=>s.id==='citySearch');
 const showPassport=active&&!excluded&&(wantsPassportGuide(query)||wantsPassportGuide(serviceQuery));
 const topics=new Map((index?.topics||[]).map((r:any)=>[r.url,r]));
 // The main search lists matching city topics below the app's own results; the Service tab keeps the full official view.
 const results=active&&!excluded?rankTopics(serviceQuery,[...topics.values()],500):[];
 const exact=includeOfficial&&results[0]?.kind==='service'&&normalize(results[0].title).replaceAll(' ','')===normalize(serviceQuery).replaceAll(' ','')?results[0]:null;
 const otherResults=exact?results.filter((r:any)=>r.url!==exact.url):results;
 const shownCity=includeOfficial?6:3,showCity=active&&(otherResults.length>0||wantsCity&&!exact);
 const old=status?.status==='error'||!index?.checkedAt||Date.now()-Date.parse(index.checkedAt)>36*3600000;
 useEffect(()=>{setExpanded(false);setLocalExpanded(false)},[query]);
 return <section className="city-search" aria-label="Gemeinsame Suche in Verl kompakt" id="app-search">
  <form className="city-search-form" role="search" onSubmit={e=>{e.preventDefault();setSuggesting(false);onQuery(query);input.current?.blur()}}>
   <label className="city-search-input"><Search size={23}/><span className="sr-only">{searchLabel}</span><input ref={input} id="global-search-input" type="search" value={query} maxLength={160} role="combobox" aria-autocomplete="list" aria-expanded={suggestions.length>0} aria-controls="search-suggestions" aria-activedescendant={suggestions[picked]?'search-suggestion-'+picked:undefined} autoComplete="off" onKeyDown={onKeys} onFocus={()=>{if(query)onQuery(query)}} onChange={e=>{setSuggesting(true);setPicked(-1);onQuery(e.target.value)}} placeholder={includeOfficial?'Städtische Dienstleistungen, Öffnungszeiten …':'Was suchst du in Verl?'} aria-label={searchLabel} autoComplete="off"/>{query&&<button type="button" aria-label="Suche löschen" onClick={()=>{onQuery('');setTimeout(()=>input.current?.focus(),0)}}><X size={19}/></button>}</label>
   <button type="submit" className="primary-button" aria-label="Suche starten"><Search size={19}/><span>Suchen</span></button>
  </form>
  <ul className="search-suggestions" id="search-suggestions" role="listbox" aria-label="Suchvorschläge" hidden={!suggestions.length}>
   {suggestions.map((s:any,i:number)=><li key={s.key} id={'search-suggestion-'+i} role="option" aria-selected={i===picked} onPointerDown={e=>e.preventDefault()} onClick={()=>choose(s)}><strong data-no-translate={s.type==='place'?true:undefined}>{s.title}</strong><small>{s.hint}</small></li>)}
  </ul>
  <p className="sr-only" role="status">{suggestions.length?<><span>Vorschläge unter dem Suchfeld:</span> <span data-no-translate>{suggestions.length}</span></>:null}</p>
  {!query&&showExamples&&<div className="city-search-examples"><span>Direkt finden:</span>{['Bibliothek','Müll','Restaurants'].map(s=><button key={s} onClick={()=>onQuery(displayText(s))}>{s}</button>)}</div>}
  {query.length===1&&<p className="city-search-hint">Gib mindestens zwei Zeichen ein.</p>}
  {active&&!excluded&&localResults.length===0&&results.length===0&&!includeOfficial&&!showPassport&&<div className="city-no-results" role="status"><strong>Keine passenden Inhalte gefunden.</strong><p>Hier liegen keine geprüften Angaben zu deiner Suche vor. Bitte prüfe die offizielle Suche der Stadt Verl.</p><a className="outline-button" href={officialSearchURL(serviceQuery)} target="_blank" rel="noreferrer">Offizielle Suche der Stadt Verl <ArrowUpRight size={17}/></a><p><span>Ein Betrieb oder eine Branche fehlt hier? Verl kompakt erfasst nur einzeln geprüfte Einträge. Viele Verler Betriebe findest du hier:</span> <a href="https://www.verl.de/wirtschaft-arbeit/branchenverzeichnis.html" target="_blank" rel="noreferrer">Branchenverzeichnis der Stadt Verl</a></p><button className="outline-button" onClick={()=>{onQuery('');setTimeout(()=>input.current?.focus(),0)}}>Suche zurücksetzen</button></div>}
  {active&&localResults.some((r:any)=>r.approximate)&&<p className="city-search-hint" role="status">Auch ähnliche Schreibweisen werden berücksichtigt.</p>}
  {active&&excluded&&<p className="city-no-results">Keine passenden Inhalte in dieser App gefunden.</p>}
  {active&&exact&&<article className="city-result-wrap exact-city-result"><a className="city-result" href={exact.url} target="_blank" rel="noreferrer"><span className="circle-icon blue"><Landmark size={21}/></span><span><small>Direkter Treffer</small><strong>{exact.title}</strong><span>Zur offiziellen Information</span></span><ArrowUpRight size={21}/></a><SourceCredit name="Stadt Verl"/><FavoriteButton item={exact} favorites={favorites} onToggle={onToggleFavorite}/></article>}
  {active&&!excluded&&(wantsIdCardGuide(query)||wantsIdCardGuide(serviceQuery))&&<IdCardGuide check={data.idCard} onOpenHours={onOpenHours} id="search-id-card"/>}
  {showPassport&&<PassportGuide onOpenHours={onOpenHours} id="search-passport"/>}
  {active&&localResults.length>0&&<section className="app-search-results"><div className="section-heading"><div><span className="eyebrow">In dieser App</span><h2>Direkt zum passenden Inhalt</h2></div></div><div className="app-search-grid">{localResults.slice(0,localExpanded?30:8).map((r:any)=>r.section==='services'&&r.url?<a className="app-search-link" key={r.key} href={r.url} target="_blank" rel="noreferrer"><span className="tag tag-green">{r.kind}</span><strong>{r.title}</strong><small>{r.description}</small><ArrowUpRight size={18}/></a>:<button key={r.key} onClick={()=>onSelectApp(r)}><span className="tag tag-green">{r.kind}</span><strong>{r.title}</strong><small>{r.description}</small><ArrowUpRight size={18}/></button>)}</div>{localResults.length>8&&<button className="text-button" onClick={()=>setLocalExpanded(!localExpanded)}>{localExpanded?'Weniger App-Treffer':'Weitere App-Treffer'}</button>}</section>}
  {showCity&&<div className={'city-search-results'+(includeOfficial?'':' city-search-results-compact')}>
   <div className="city-results-heading"><div><span className="eyebrow">Offizielle Angebote</span><h2>Bei der Stadt Verl</h2></div><span className="city-result-count">{countText(otherResults.length,'results')}</span></div>
   <div className="city-search-status" role="status"><ShieldCheck size={16}/>Suche auf diesem Gerät. Nur beim Öffnen eines externen Suchlinks wird dein Suchbegriff übermittelt.</div>
   {old&&<p className="city-search-hint">Das gespeicherte Themenverzeichnis konnte zuletzt nicht bestätigt werden. Aktuelle Angaben findest du auf den verlinkten Stadtseiten.</p>}
   {otherResults.length>0?<div className="city-result-grid">{otherResults.slice(0,expanded?500:shownCity).map((r:any)=><article key={r.url} className="city-result-wrap"><a className="city-result" href={r.url} target="_blank" rel="noreferrer"><span className="circle-icon blue"><Landmark size={21}/></span><span><small>{r.kind==='service'?'Städtische Dienstleistung':'Offizielle Stadtseite'}</small><strong>{r.title}</strong><span>Zur offiziellen Information</span></span><ArrowUpRight size={21}/></a><SourceCredit name="Stadt Verl"/><FavoriteButton item={r} favorites={favorites} onToggle={onToggleFavorite}/></article>)}</div>:<p className="city-no-results">Kein passendes Stadt-Thema gefunden. Versuche ein anderes Stichwort oder öffne die vollständige Suche der Stadt.</p>}
   <div className="city-search-actions">{otherResults.length>shownCity&&<button className="outline-button" onClick={()=>setExpanded(!expanded)}>{expanded?'Weniger Treffer':`Alle ${countText(otherResults.length,'results')} anzeigen`}</button>}<a className="outline-button" href={officialSearchURL(serviceQuery)} target="_blank" rel="noreferrer">Auf verl.de weitersuchen <ArrowUpRight size={17}/></a>{onNews&&<button className="text-button" onClick={onNews}>Passende Nachrichten <ArrowUpRight size={16}/></button>}<a className="text-button" href={CITY_PORTAL} target="_blank" rel="noreferrer">Serviceportal <ArrowUpRight size={16}/></a></div>
   {includeOfficial&&<p className="city-search-hint">Die Treffer öffnen das jeweilige Thema direkt bei der Stadt Verl. Nachrichten dieser App findest du in der Rubrik „Nachrichten“.</p>}
  </div>}
 </section>
}

