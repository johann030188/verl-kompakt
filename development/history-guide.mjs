// Verl früher: kurzer, belegter Einstieg in die Stadtgeschichte (history-guide.json) und Prüfstand der Links.
// Die Links werden im stündlichen Ablauf höchstens einmal täglich auf Erreichbarkeit geprüft
// (refresh-directory-links.mjs → directory-links.json); Inhalte der Seiten werden dabei nicht übernommen.
import {linkIssue} from './opening-directory.mjs';

const href=url=>{try{return new URL(url).href}catch{return String(url||'')}};

// Prüfstand für die Linkliste: automatisch, wenn die tägliche Prüfung alle Links kennt; sonst das Datum der
// redaktionellen Prüfung. Ohne gültiges Datum gibt es keinen Prüfstand (statt „noch nicht bestätigt“).
export function historyLinkCheck(guide,state,now=new Date()){
 const links=Array.isArray(guide?.links)?guide.links:[];
 const rows=links.map(l=>state?.links?.[href(l.url)]);
 const issues=Object.fromEntries(links.map(l=>[l.id,state?linkIssue(state,l.url,now):null]).filter(([,issue])=>issue));
 const auto=links.length>0&&rows.every(Boolean)&&Number.isFinite(Date.parse(state?.checkedAt||''));
 if(auto)return {mode:'auto',at:state.checkedAt,issues};
 const manual=/^\d{4}-\d{2}-\d{2}$/.test(guide?.checkedAt||'')?guide.checkedAt:null;
 return manual?{mode:'manual',at:manual,issues}:{mode:'none',at:null,issues};
}

// Nur https-Links, nur Stationen mit Jahr, Ort und Text: unvollständige Angaben werden nicht angezeigt.
export function historyGuide(guide){
 const safe=url=>{try{const u=new URL(url);return u.protocol==='https:'?u.href:null}catch{return null}};
 return {
  ...guide,
  chronicleURL:safe(guide?.chronicle?.url),
  stations:(guide?.stations||[]).filter(s=>s?.year&&s?.place&&s?.text),
  links:(guide?.links||[]).map(l=>({...l,url:safe(l.url)})).filter(l=>l.title&&l.url)
 };
}
