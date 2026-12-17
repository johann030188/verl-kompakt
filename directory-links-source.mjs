// Erreichbarkeit der Quellenseiten im Orte-Verzeichnis (development/directory-extras.json, restaurants.json).
// Geprüft wird nur, ob die verlinkte Seite noch antwortet. Inhalte wie Öffnungszeiten werden dabei weder gelesen
// noch übernommen; sie bleiben redaktionell bzw. über die eigenen Quellabrufe geprüft.
export const RECHECK_HOURS=20; // höchstens etwa einmal täglich je Quelle anfragen

// ok: Seite antwortet · gone: Seite gelöscht (404/410) · blocked: Anbieter lässt automatische Abrufe nicht zu
// (kein Hinweis auf ein Problem der Seite) · error: Server- oder Netzwerkfehler
export function classify(code){
 if(code>=200&&code<400)return 'ok';
 if(code===404||code===410)return 'gone';
 if(code===401||code===403||code===429)return 'blocked';
 return 'error';
}

export function directoryLinkURLs(extras=[],restaurants={}){
 const urls=new Set();
 for(const x of [...extras,...(restaurants?.items||[])]){try{const u=new URL(x.sourceURL);if(u.protocol==='https:')urls.add(u.href)}catch{}}
 return [...urls].sort();
}

export async function checkLink(url,fetchImpl=fetch){
 const request=method=>fetchImpl(url,{method,redirect:'follow',headers:{'User-Agent':'VerlKompakt/1.0 (Linkpruefung)'},signal:AbortSignal.timeout(10000)});
 try{
  let r=await request('HEAD');
  // Manche Server beantworten HEAD nicht oder anders als GET.
  if(r.status===403||r.status===405||r.status===501||r.status>=500)r=await request('GET');
  return {status:classify(r.status),code:r.status};
 }catch(e){return {status:'error',error:(e?.name==='TimeoutError'?'Zeitüberschreitung':String(e?.cause?.code||e?.message||e)).slice(0,120)}}
}

const failing=l=>l?.status==='gone'||l?.status==='error';
export function nextLinkState(previous={},results={},now=new Date()){
 const at=now.toISOString(),links={};
 for(const [url,r] of Object.entries(results)){
  const old=previous?.links?.[url];
  const row={status:r.status};
  if(r.code)row.code=r.code;
  const lastOkAt=r.status==='ok'?at:old?.lastOkAt;
  if(lastOkAt)row.lastOkAt=lastOkAt;
  if(failing(r))row.failingSince=failing(old)&&old.failingSince?old.failingSince:at;
  links[url]=row;
 }
 return {checkedAt:at,links};
}

export function shouldRecheck(previous,now=new Date()){
 const last=Date.parse(previous?.checkedAt||'');
 return !Number.isFinite(last)||now.getTime()-last>=RECHECK_HOURS*3600000;
}

// Den Hinweis in der App berechnet linkIssue() in development/opening-directory.mjs.
