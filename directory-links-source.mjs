// Erreichbarkeit der Quellenseiten im Orte-Verzeichnis (development/directory-extras.json, restaurants.json).
// Geprüft wird, ob die verlinkte Seite noch antwortet. Inhalte wie Öffnungszeiten werden dabei weder gelesen
// noch übernommen; sie bleiben redaktionell bzw. über die eigenen Quellabrufe geprüft. Einzige Ausnahme:
// Bei Notdiensten wird nachgesehen, ob die angegebene Telefonnummer noch auf der offiziellen Seite steht.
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

// Umleitung einer Unterseite auf die Startseite derselben Website (oder einer anderen Startseite).
export function landsOnStartPage(url,finalURL){
 try{const from=new URL(url),to=new URL(finalURL||url);const root=u=>u.pathname.replace(/\/(index\.(html?|php))?$/,'')===''&&!u.search;return !root(from)&&root(to)}catch{return false}
}

export async function checkLink(url,fetchImpl=fetch){
 const request=method=>fetchImpl(url,{method,redirect:'follow',headers:{'User-Agent':'VerlKompakt/1.0 (Linkpruefung)'},signal:AbortSignal.timeout(10000)});
 try{
  let r=await request('HEAD');
  // Manche Server beantworten HEAD nicht oder anders als GET.
  if(r.status===403||r.status===405||r.status===501||r.status>=500)r=await request('GET');
  // Leitet eine Unterseite auf die Startseite um, ist der verlinkte Inhalt nicht mehr da.
  if(classify(r.status)==='ok'&&landsOnStartPage(url,r.url))return {status:'gone',code:r.status,landing:true};
  return {status:classify(r.status),code:r.status};
 }catch(e){return {status:'error',error:(e?.name==='TimeoutError'?'Zeitüberschreitung':String(e?.cause?.code||e?.message||e)).slice(0,120)}}
}

// Notdienste & Hilfe: Steht die angegebene Telefonnummer noch auf der offiziellen Seite? Gesucht wird nur die
// Ziffernfolge (Leerzeichen, Schrägstrich, Klammern und Bindestriche dazwischen erlaubt); kein Text wird übernommen.
export function phonePattern(phone){
 const d=String(phone||'').replace(/\D/g,'');if(d.length<3)return null;
 return new RegExp('(?<!\\d)'+[...d].join('[\\s/().–-]*')+'(?!\\d)');
}
export function confirmedPhones(html,phones=[]){
 const text=String(html||'').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;|&#160;|\u00a0/g,' ');
 return [...new Set(phones.map(p=>String(p||'').replace(/\D/g,'')).filter(d=>phonePattern(d)?.test(text)))].sort();
}
export async function checkPhones(url,phones,fetchImpl=fetch){
 try{
  const r=await fetchImpl(url,{method:'GET',redirect:'follow',headers:{'User-Agent':'VerlKompakt/1.0 (Linkpruefung)'},signal:AbortSignal.timeout(15000)});
  if(r.status<200||r.status>=300)return null;
  return confirmedPhones(await r.text(),phones);
 }catch{return null}
}

const failing=l=>l?.status==='gone'||l?.status==='error';
export function nextLinkState(previous={},results={},now=new Date()){
 const at=now.toISOString(),links={};
 for(const [url,r] of Object.entries(results)){
  const old=previous?.links?.[url];
  const row={status:r.status};
  if(r.code)row.code=r.code;
  if(r.landing)row.landing=true;
  const lastOkAt=r.status==='ok'?at:old?.lastOkAt;
  if(lastOkAt)row.lastOkAt=lastOkAt;
  if(failing(r))row.failingSince=failing(old)&&old.failingSince?old.failingSince:at;
  // Bestätigte Telefonnummern: neu mit Prüfzeit, sonst die letzte Bestätigung mit ihrer alten Zeit.
  if(Array.isArray(r.phones)){row.phones=r.phones;row.phonesAt=at;}
  else if(Array.isArray(old?.phones)&&old.phonesAt){row.phones=old.phones;row.phonesAt=old.phonesAt;}
  links[url]=row;
 }
 return {checkedAt:at,links};
}

export function shouldRecheck(previous,now=new Date()){
 const last=Date.parse(previous?.checkedAt||'');
 return !Number.isFinite(last)||now.getTime()-last>=RECHECK_HOURS*3600000;
}

// Den Hinweis in der App berechnet linkIssue() in development/opening-directory.mjs.
