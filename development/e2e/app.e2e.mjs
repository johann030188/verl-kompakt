// Browser acceptance tests for Verl kompakt (master prompt, section 23).
// Runs the built app from the repository root under /verl-kompakt/ in real browser engines.
//   npm --prefix development run test:e2e
// Environment:
//   E2E_BASE_URL      test a deployed site instead of the local build (e.g. the GitHub Pages URL)
//   E2E_REQUIRE_WEBKIT=1  fail instead of skipping when WebKit (Safari engine) is not installed
// These tests use emulated devices. They are no substitute for a check on a real iPhone or Android phone.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium, webkit, devices} from 'playwright';
import {wasteFixture} from '../waste-fixture.mjs';

test('Wertstoffhof: Annahme-Einschränkungen direkt bei Sonderzeiten und heutigen Zeiten (375/402 px, DE/RU, Aa)',async()=>{
 const specialHours=[{date:'2026-12-26',ranges:[]},
  {date:'2027-01-02',ranges:[['08:00','13:00']],note:'Keine Sonderabfälle.'},
  {date:'2027-01-06',ranges:[['14:00','18:00']],note:'Ausschließlich Papier und Verpackungen.'}];
 const sourceURL='https://www.verl.de/aktuelles/oeffnungszeiten-von-wertstoffhof-und-gartenabfallannahme.html';
 for(const width of [375,402])for(const language of ['de','ru']){
  const profile={...PROFILES[0],device:{...PROFILES[0].device,viewport:{width,height:874}}};
  const {context,page,errors}=await open(profile,base,{serviceWorkers:'block'});
  let stamp='2026-12-22T10:00:00+01:00';
  try{
   await context.addInitScript(()=>localStorage.setItem('verl-large','true'));
   await page.clock.install({time:new Date(stamp)});
   // Render the verified schema as an isolated fixture; public data stays unchanged.
   await context.route('**/opening-hours.json*',route=>{
    const data=JSON.parse(fs.readFileSync(path.join(root,'opening-hours.json'),'utf8'));
    data.items=data.items.map(item=>item.id!=='wertstoffhof-verl'?item:{...item,status:'ok',checkedAt:stamp,specialHours,
     extraSources:[{kind:'specialHours',sourceURL,title:'Öffnung rund um den Jahreswechsel',status:'ok',checkedAt:stamp,specialHours,notes:[]}]});
    return route.fulfill({contentType:'application/json',body:JSON.stringify(data)});
   });
   const labels=language==='ru'?['Опасные отходы не принимаются.','Только бумага и упаковка.']:specialHours.slice(1).map(x=>x.note);
   for(const date of ['2026-12-22','2027-01-02','2027-01-06']){
    stamp=date+'T'+(date==='2027-01-06'?'15':'10')+':00:00+01:00';
    await page.clock.setFixedTime(new Date(stamp));
    await page.goto(base+'?bereich=openings&lang='+language,{waitUntil:'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    await page.locator('.directory-controls select').first().selectOption('Entsorgung');
    const card=page.locator('[data-place="wertstoffhof-verl"]'),summary=card.locator('details.opening-entry>summary');
    if(date!=='2026-12-22'){
     const index=date==='2027-01-02'?0:1;
     await summary.getByText(labels[index],{exact:true}).waitFor();
     assert.ok((await summary.innerText()).includes(index===0?'08:00–13:00':'14:00–18:00'));
    }
    await summary.click();
    for(let i=0;i<2;i++)if(specialHours[i+1].date>=date){
     const row=card.locator('.opening-special').filter({has:page.locator('time[datetime="'+specialHours[i+1].date+'"]')});
     await row.getByText(labels[i],{exact:true}).waitFor();
     assert.ok((await row.innerText()).includes(i===0?'08:00–13:00':'14:00–18:00'));
    }
    if(date!=='2026-12-22')await card.locator('.opening-today').getByText(labels[date==='2027-01-02'?0:1],{exact:true}).waitFor();
    assert.equal(await card.locator('a[href="'+sourceURL+'"]').count(),1);
    assert.ok(await overflowX(page)<=1,width+'/'+language+'/'+date);
   }
   assert.deepEqual(errors,[]);
  }finally{await context.close()}
 }
});

test('Quellenangaben und Original-Links bleiben auf dem Handy getrennt und lesbar', async () => {
 for (const [width, language] of [[375,'de'],[402,'ru']]) {
  const profile={...PROFILES[0],device:{...PROFILES[0].device,viewport:{width,height:800}}};
  const {context,page,errors}=await open(profile,base,{serviceWorkers:'block'});
  try {
   await context.addInitScript(()=>localStorage.setItem('verl-large','true'));
   const labels=language==='ru'?['К статье','К событию']:['Zum Artikel','Zur Veranstaltung'];
   for (const [area,selector,label] of [['news','.news-card',labels[0]],['events','.event-card',labels[1]],['openings','[data-place="wertstoffhof-verl"]',null]]) {
    await page.goto(base+'?bereich='+area+'&lang='+language,{waitUntil:'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    if(area==='openings')await page.locator('.directory-controls select').first().selectOption('Entsorgung');
    const card=page.locator(selector).filter({has:page.locator(label?'.original-link':'.source-credit')}).first();
    const credit=card.locator('.source-credit').first();
    await credit.waitFor();
    assert.equal(await credit.evaluate(e=>!!e.closest('a,button')||!!e.querySelector('a,button')),false);
    assert.ok(await credit.locator('bdi').innerText());
    if(label===null)await card.locator('summary').first().click();
    const link=label?card.getByRole('link',{name:label,exact:true}):card.locator('.original-link').first();
    await link.waitFor();
    assert.match(await link.getAttribute('href'),/^https:\/\/[^/]+\/.+/);
    if(area==='openings')assert.equal(await link.getAttribute('href'),'https://www.verl.de/service/abfallentsorgung/haeufige-fragen-zur-abfallentsorgung.html');
    assert.ok((await link.boundingBox()).height>=44);
    assert.ok(await overflowX(page)<=1,width+'/'+language+'/'+area);
   }
   assert.deepEqual(errors,[]);
  } finally {await context.close();}
 }
});

// Isolate fixed-date/navigation checks from first service-worker activation.
// The separate offline test still requires an active worker and a real offline reload.
test('Erstnutzer 22.12.: Tipps zählen in Wochenende, Heute und gewähltem Kalendertag',async()=>{
 const {context,page}=await open(PROFILES[1],base,{serviceWorkers:'block'});
 try{
  await page.clock.install({time:new Date('2026-12-22T11:00:00+01:00')});
  await page.goto(base+'?bereich=events',{waitUntil:'networkidle'});
  await page.locator('main[aria-busy="false"]').waitFor();
  await page.getByRole('button',{name:'Dieses Wochenende',exact:true}).click();
  const appointments=page.locator('.events-appointments');
  await appointments.getByRole('heading',{name:'Spielzeugmarkt',exact:true}).waitFor();
  assert.ok(!(await appointments.innerText()).includes('0 Termine'));
  assert.equal(await appointments.locator('.event-card').count(),1);
  await page.getByRole('button',{name:'Heute',exact:true}).click();
  assert.ok((await appointments.locator('.event-card').allTextContents()).every(t=>t.includes('22.12.')));
  await page.locator('.calendar-toggle > summary').click();
  await page.getByRole('button',{name:/27\. Dezember/}).click();
  await appointments.getByRole('heading',{name:'Spielzeugmarkt',exact:true}).waitFor();
  assert.equal(await appointments.locator('.event-card').count(),1);
 }finally{await context.close()}
});

test('Erstnutzer: Notruf zuerst, bekannte Suchziele und direkte Sonderzeiten',async()=>{
 const {context,page}=await open(PROFILES[1],base,{serviceWorkers:'block'});
 try{
  await page.clock.install({time:new Date('2026-12-22T11:00:00+01:00')});
  await page.goto(base+'?bereich=help',{waitUntil:'networkidle'});
  await page.locator('main[aria-busy="false"]').waitFor();
  const calls=page.locator('.help-urgent a.primary-button');
  assert.equal(await calls.nth(0).getAttribute('href'),'tel:112');
  assert.equal(await calls.nth(1).getAttribute('href'),'tel:116117');
  for(const [term,title] of [['Schule','Schulen'],['arzt','Ärzte & Apotheken'],['bibiliothek','Bibliothek Verl'],['bus','Bus & Verkehr'],['garbage','Dein Abfallkalender']]){
   await page.goto(base,{waitUntil:'networkidle'});await search(page,term);
   assert.ok((await page.locator('.app-search-grid > *').first().innerText()).includes(title),term);
  }
  for(const term of ['toilette','silvester']){
   await page.goto(base,{waitUntil:'networkidle'});await search(page,term);
   assert.ok(await page.getByRole('link',{name:'Offizielle Suche der Stadt Verl',exact:true}).isVisible());
  }
  await page.goto(base,{waitUntil:'networkidle'});
  await page.locator('main[aria-busy="false"]').waitFor();
  // Vergangene Markttage fallen beim stündlichen Abruf aus den Daten. Den Hinweis gibt es nur, solange
  // in den sieben Tagen ab dem Testdatum noch ein verlegter Markttag (nicht freitags) steht.
  const moved=JSON.parse(fs.readFileSync(new URL('../../live.json',import.meta.url),'utf8')).events
    .some(e=>e.title==='Wochenmarkt'&&e.date>='2026-12-22'&&e.date<='2026-12-28'&&new Date(e.date+'T12:00:00Z').getUTCDay()!==5);
  assert.equal(await page.locator('.home-soon a[href*="wochenmarkt-zweimal-dienstags"]').count(),moved?1:0);
  await page.getByRole('button',{name:'Alle anzeigen',exact:true}).click();
  await page.locator('.home-soon button').filter({hasText:'Bibliothek · Service'}).click();
  const card=page.locator('[data-place="bibliothek-verl"] details[open]');await card.waitFor();
  await card.getByRole('heading',{name:'Service mit Personal',exact:true}).waitFor();
  assert.ok((await card.innerText()).includes('Open Library · ohne Personal'));
  await page.goto(base,{waitUntil:'networkidle'});
  await page.locator('main[aria-busy="false"]').waitFor();
  await page.locator('.home-soon button').filter({hasText:'Hallenbad'}).click();
  const closure=page.locator('.pool-notices');await closure.waitFor();
  // Weiches Scrollen abwarten: auf langsamen Rechnern ist es nach 300 ms noch unterwegs.
  let box=await closure.boundingBox();
  for(let i=0;i<20&&!(box.y>=0&&box.y<page.viewportSize().height*.7);i++){await page.waitForTimeout(150);box=await closure.boundingBox();}
  assert.ok(box.y>=0&&box.y<page.viewportSize().height*.7,'Schließzeit nicht direkt sichtbar');
 }finally{await context.close()}
});

test('Menüzeile: kurze Knöpfe, offener Bereich sichtbar; Sprachmenü schließt nach der Wahl', async () => {
  const {context,page} = await open(PROFILES[1], base, {serviceWorkers:'block'});
  try {
    const width = page.viewportSize().width;
    for (const id of ['openings','outings','pools','waste','help','saved-events']) {
      await page.goto(base+'?bereich='+id, {waitUntil:'networkidle'});
      await page.locator('main[aria-busy="false"]').waitFor();
      await page.waitForTimeout(600);
      const active = await page.locator('.sub-nav button.active').boundingBox();
      assert.ok(active && active.x >= -1 && active.x + active.width <= width + 1, id+': offener Bereich nicht sichtbar');
      for (const box of await page.locator('.sub-nav button').evaluateAll(b => b.map(x => x.getBoundingClientRect().width)))
        assert.ok(box < width * .75, id+': Menüknopf zu breit');
      assert.ok(await overflowX(page) <= 1, id);
    }
    await openLanguages(page);
    await page.locator('.language-choice button[lang="ru"]').click();
    assert.equal(await page.locator('.language-selector').evaluate(e => e.open), false, 'Sprachmenü bleibt offen');
  } finally { await context.close(); }
});

test('Finden & Teilen: Bibliothek der Dinge und Bücherschränke, keine Anzeigen-, Auto- oder Mietsuche', async () => {
  const {context,page} = await open(PROFILES[1], base, {serviceWorkers:'block'});
  try {
    await page.goto(base+'?bereich=market', {waitUntil:'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    assert.equal(await page.locator('[data-finding="bookshelves"] li').count(), 4);
    assert.ok(await page.locator('[data-finding="library-things"]').getByRole('link', {name: 'Zur Bibliothek der Dinge'}).isVisible());
    assert.equal(await page.locator('.market-section [role="tab"], .market-section input, .market-section select, .market-section form').count(), 0);
    assert.equal(await page.locator('a[href*="kleinanzeigen"], a[href*="immobilienscout"], a[href*="autoscout"], a[href*="mobile.de"]').count(), 0);
    assert.ok(await overflowX(page) <= 1);
    await page.goto(base, {waitUntil:'networkidle'});
    await search(page, 'Bücherschrank');
    await page.locator('.app-search-grid > *').first().click();
    await page.locator('[data-finding="bookshelves"]').waitFor();
  } finally { await context.close(); }
});

test('Familie → Spielplätze: Kachel, Ortsteile, Routenlink und Suchtreffer', async () => {
  const {context,page} = await open(PROFILES[1], base, {serviceWorkers:'block'});
  try {
    await page.goto(base+'?bereich=family', {waitUntil:'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    await page.locator('.home-utility').getByRole('button', {name: 'Spielplätze'}).click();
    assert.equal(await page.locator('.playground-district').count(), 5);
    await page.locator('[data-district="Sende"] summary').click();
    const card = page.locator('#spielplatz-kieselweg');
    await card.waitFor();
    assert.match(await card.getByRole('link', {name: 'Route in Google Maps'}).getAttribute('href'), /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=51\.90426%2C8\.55637$/);
    assert.equal(await page.locator('.playgrounds iframe, .playgrounds img').count(), 0);
    assert.ok(await overflowX(page) <= 1);
    await page.goto(base, {waitUntil:'networkidle'});
    await search(page, 'Spielplatz Peitzweg');
    await page.locator('.app-search-grid > *').first().click();
    await page.locator('#spielplatz-peitzweg').waitFor();
    await page.waitForFunction(() => { const r = document.getElementById('spielplatz-peitzweg').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; });
    assert.equal(await page.locator('[data-district="Kaunitz"]').getAttribute('open'), '');
  } finally { await context.close(); }
});

test('Daumen-Leiste: auf dem Handy liegen Rubriken und Zurück-Pfeil unten und ganz sichtbar', async () => {
  for (const width of [365, 402]) {
    const profile = {...PROFILES[0], device:{...PROFILES[0].device, viewport:{width, height:760}}};
    const {context, page, errors} = await open(profile, base, {serviceWorkers:'block'});
    try {
      await go(page, 'Familie');
      const bar = page.locator('.thumb-bar'), playgrounds = bar.getByRole('button', {name:'Spielplätze', exact:true});
      await playgrounds.click();
      await page.locator('.playground-district').first().waitFor();
      assert.deepEqual(await bar.locator('.sub-nav button').allInnerTexts(), ['Kurse','Ausflüge','Spielplätze','Bäder']);
      assert.equal(await page.locator('.app-back-row').count(), 0);
      const menu = await page.locator('.mobile-main-nav').boundingBox(), box = await bar.boundingBox();
      assert.ok(box.y > 760 * .6 && box.y + box.height <= menu.y + 1, width+': Leiste nicht direkt über dem Hauptmenü');
      for (const button of await bar.locator('button').all()) {
        const b = await button.boundingBox();
        assert.ok(b.x >= 0 && b.x + b.width <= width + 1 && b.height >= 44, width+': Knopf abgeschnitten oder zu klein');
      }
      // Der letzte Inhalt bleibt oberhalb der Leiste erreichbar.
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(300);
      const last = await page.locator('footer').boundingBox();
      assert.ok(last.y + last.height <= (await bar.boundingBox()).y + 2, width+': Leiste verdeckt das Seitenende');
      await bar.getByRole('button', {name:/Zurück/}).click();
      await page.locator('main[data-area="family"]').waitFor();
      assert.ok(await overflowX(page) <= 1);
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
  const desktop = await open(PROFILES[6], base+'?bereich=playgrounds', {serviceWorkers:'block'});
  try {
    await desktop.page.locator('.playground-district').first().waitFor();
    assert.equal(await desktop.page.locator('.thumb-bar').count(), 0);
    assert.ok(await desktop.page.locator('.nav-wrap .sub-nav').getByRole('button', {name:'Familie & Kurse', exact:true}).isVisible());
  } finally { await desktop.context.close(); }
});

test('Rathaus-Seite, SC Verl unter Freizeit und Gebrauchtwaren', async () => {
  const profile = {...PROFILES[0], device:{...PROFILES[0].device, viewport:{width:365, height:760}}};
  const {context, page, errors} = await open(profile, base, {serviceWorkers:'block'});
  try {
    await go(page, 'Mehr');
    const more = await page.locator('.more-list').innerText();
    assert.ok(more.includes('Rathaus') && !more.includes('SC Verl'), 'Mehr-Liste');
    await page.locator('.more-list button').filter({hasText:'Rathaus'}).click();
    await page.locator('.rathaus').waitFor();
    const links = page.locator('.rathaus li a');
    assert.equal(await links.count(), 31);
    for (const href of await links.evaluateAll(a => a.map(x => x.href))) assert.match(href, /serviceportal\?ansicht=dienstleistung&eintrag=\d+$/);
    const bar = page.locator('.thumb-bar');
    assert.deepEqual(await bar.locator('.sub-nav button').allInnerTexts(), ['A–Z','Rathaus','Leihen','Geschichte']);
    const tops = await bar.locator('button').evaluateAll(b => [...new Set(b.map(x => Math.round(x.getBoundingClientRect().top)))]);
    assert.equal(tops.length, 1, 'Leiste nicht in einer Zeile');
    assert.ok(await overflowX(page) <= 1);
    await bar.getByRole('button', {name:'A–Z', exact:true}).click();
    const entry = page.locator('#abc-sc-verl');
    await entry.waitFor();
    assert.equal(await page.locator('#abc-group-1 #abc-sc-verl').count(), 1, 'SC Verl nicht unter Freizeit & Gemeinschaft');
    await entry.locator('summary').click();
    await entry.getByRole('button', {name:/Spielplan und Tabelle/}).click();
    await page.locator('main[data-area="sc"]').waitFor();
    assert.equal(await bar.locator('.sub-nav button[aria-current="page"]').innerText(), 'A–Z');
    await bar.getByRole('button', {name:'Leihen', exact:true}).click();
    await page.locator('[data-finding="secondhand"]').waitFor();
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('Wetter: Uhr mit Sekunden und Vorhersage zum Aufklappen', async () => {
  const profile = {...PROFILES[0], device:{...PROFILES[0].device, viewport:{width:320, height:700}}};
  const {context, page, errors} = await open(profile, base, {serviceWorkers:'block'});
  const now = Date.now(), iso = t => new Date(t).toISOString();
  const day = i => new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Berlin'}).format(now + i * 86400000);
  const days = [3,61,71,0,2,45,95].map((code, i) => ({date:day(i), code, max:8-i, min:1-i, rain:i*10}));
  try {
    await page.route('**/weather.json*', route => route.fulfill({contentType:'application/json', body:JSON.stringify({temperature:5, code:3, observedAt:iso(now), measured:{temperature:2.6, observedAt:iso(now), station:'Guetersloh', distanceKm:11}, forecast:{checkedAt:iso(now), days}})}));
    await page.reload({waitUntil:'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    const clock = page.locator('.local-now-time time');
    await page.locator('.local-forecast-hint').waitFor();
    const first = await clock.innerText();
    assert.match(first, /^\d{2}:\d{2}:\d{2}$/);
    await page.waitForTimeout(1600);
    assert.notEqual(await clock.innerText(), first, 'Sekunden laufen nicht');
    assert.equal(await page.locator('.local-forecast li').first().isVisible(), false);
    await page.locator('.local-weather-details > summary').click();
    assert.equal(await page.locator('.local-forecast li').count(), 7);
    // Der gemessene Wert geht vor dem berechneten und nennt die Station.
    assert.equal(await page.locator('.local-weather strong').innerText(), '3 °C');
    assert.match(await page.locator('.local-temp-origin').innerText(), /Gemessen an der Station Guetersloh \(11 km\)/);
    assert.match(await page.locator('.local-forecast li').nth(1).innerText(), /Regen[\s\S]*10 %[\s\S]*7°[\s\S]*0°/);
    assert.ok(await overflowX(page) <= 1);
    await page.getByRole('button', {name:'Schriftgröße ändern'}).click();
    assert.ok(await overflowX(page) <= 1, 'große Schrift');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TYPES = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json','.txt':'text/plain; charset=utf-8'};

function serve() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (!url.pathname.startsWith('/verl-kompakt/')) { res.writeHead(404).end(); return; }
    let rel = decodeURIComponent(url.pathname.slice('/verl-kompakt/'.length)) || 'index.html';
    const file = path.resolve(root, rel);
    if (!file.startsWith(root + path.sep) || rel.split('/').some(p => p.startsWith('.')) || rel.startsWith('development/')) { res.writeHead(404).end(); return; }
    fs.readFile(file, (err, body) => {
      if (err) { res.writeHead(404).end(); return; }
      res.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store'}).end(body);
    });
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

let server, base, browsers = {};
const engines = [];
test.before(async () => {
  if (process.env.E2E_BASE_URL) base = process.env.E2E_BASE_URL.replace(/\/?$/, '/');
  else { server = await serve(); base = `http://127.0.0.1:${server.address().port}/verl-kompakt/`; }
  browsers.chromium = await chromium.launch();
  engines.push('chromium');
  try { browsers.webkit = await webkit.launch(); engines.push('webkit'); }
  catch (e) { if (process.env.E2E_REQUIRE_WEBKIT === '1') throw e; console.log('# WebKit nicht installiert – Safari-Engine-Tests werden übersprungen'); }
});
test.after(async () => { for (const b of Object.values(browsers)) await b.close(); server?.close(); });

// iPhone profiles run in WebKit when available (closest to Safari); Android/desktop in Chromium.
const PROFILES = [
  {name:'iPhone 13', device:devices['iPhone 13'], engine:'webkit'},
  {name:'iPhone SE (klein)', device:devices['iPhone SE'], engine:'webkit'},
  {name:'Android Pixel 7', device:devices['Pixel 7'], engine:'chromium'},
  {name:'iPad hoch', device:devices['iPad (gen 7)'], engine:'webkit'},
  {name:'iPad quer', device:devices['iPad (gen 7) landscape'], engine:'webkit'},
  {name:'Desktop schmal', device:{viewport:{width:1024,height:768}}, engine:'chromium'},
  {name:'Desktop breit', device:{viewport:{width:1440,height:900}}, engine:'chromium'},
];

test('Orte: Anrufen, Route und Website stehen unter Name und Adresse, ohne Dopplung', async () => {
  const profile = {...PROFILES[0], device:{...PROFILES[0].device, viewport:{width:320, height:700}}};
  const {context, page, errors} = await open(profile, base, {serviceWorkers:'block'});
  try {
    await page.locator('#global-search-input').fill('Zweirad Heier');
    await page.locator('.app-search-grid button', {hasText:'Zweirad Heier'}).first().click();
    const card = page.locator('[data-place="zweirad-heier-verl"]');
    await card.waitFor();
    await card.locator('details.opening-entry[open]').first().waitFor({timeout:10000});
    assert.deepEqual((await card.locator('.directory-actions a').allInnerTexts()).map(x => x.trim()), ['Anrufen', 'Route', 'Zur Website']);
    assert.equal(await card.locator('a[href^="tel:"]:visible').count(), 1);
    assert.equal(await card.locator('.directory-actions a').last().getAttribute('href'), 'http://zweirad-heier.de/');
    assert.equal(await card.locator('a[href="https://www.verl.de/wirtschaft-arbeit/branchenverzeichnis/zweirad-heier.html"]').count(), 1);
    assert.match(await card.locator('.directory-actions a').nth(1).getAttribute('href'), /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=G%C3%BCtersloher/);
    assert.equal(await page.locator('iframe').count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('Suchvorschläge: höchstens fünf, per Tippen und Tastatur, mit großer Schrift auf schmalem Handy', async () => {
  const profile = {...PROFILES[0], device:{...PROFILES[0].device, viewport:{width:320, height:700}}};
  const {context, page, errors} = await open(profile);
  try {
    await page.evaluate(() => localStorage.setItem('verl-large', 'true'));
    await page.reload({waitUntil:'networkidle'});
    const input = page.locator('#global-search-input'), options = page.locator('#search-suggestions [role="option"]');
    await input.fill('B');
    assert.equal(await options.count(), 0);
    await input.fill('Ba');
    assert.equal(await options.count(), 5);
    assert.equal(await input.getAttribute('aria-expanded'), 'true');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0);
    await input.press('Escape');
    assert.equal(await options.count(), 0);
    assert.equal(await input.inputValue(), 'Ba');
    // Antippen eines Betriebs öffnet den Eintrag.
    await input.fill('Elektrob');
    assert.match(await options.first().innerText(), /Elektro Beckhoff/);
    await options.first().click();
    const card = page.locator('[data-place="elektro-beckhoff-verl"]');
    await card.locator('details.opening-entry[open]').first().waitFor({timeout:10000});
    // Tastatur: Pfeil und Eingabe wählen die Kategorie und öffnen die Übersicht.
    await page.goto(base, {waitUntil:'networkidle'});
    await input.fill('Fahrsch');
    await input.press('ArrowDown');
    assert.equal(await input.getAttribute('aria-activedescendant'), 'search-suggestion-0');
    await input.press('Enter');
    await page.locator('[data-place="fahrschule-riewenherm-verl"]').waitFor();
    assert.equal(await page.locator('.directory-controls select').first().inputValue(), 'Fahrschulen');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('Suchtreffer: Der Filter ist sichtbar und hält keine andere Kategorie leer', async () => {
  const {context, page, errors} = await open(PROFILES[0]);
  try {
    const input = page.locator('#global-search-input'), bar = page.locator('.active-filter');
    const count = async () => Number(await page.locator('.directory-count strong').innerText());
    const hit = async () => {
      await page.goto(base, {waitUntil:'networkidle'});
      await input.fill('Elektrob');
      await page.locator('#search-suggestions [role="option"]').first().click();
      await bar.waitFor();
    };
    await hit();
    assert.match(await bar.innerText(), /Elektro Beckhoff/);
    assert.equal(await count(), 1);
    await page.getByRole('group', {name:'Beliebte Kategorien'}).getByRole('button', {name:'Apotheken'}).click();
    await bar.waitFor({state:'detached'});
    assert.ok(await count() >= 1, 'Apotheken dürfen nicht leer sein');
    await hit();
    await page.locator('.directory-controls select').first().selectOption('Räume & Säle mieten');
    assert.ok(await count() >= 1, 'Räume dürfen nicht leer sein');
    await hit();
    await bar.getByRole('button', {name:'Alle anzeigen'}).click();
    await bar.waitFor({state:'detached'});
    assert.ok(await count() > 100);
    assert.ok(await overflowX(page) <= 1);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

async function open(profile, url = base, options = {}) {
  const engine = browsers[profile.engine] ? profile.engine : 'chromium';
  const {defaultBrowserType, ...device} = profile.device;
  const context = await browsers[engine].newContext({...device, locale:'de-DE', timezoneId:'Europe/Berlin', acceptDownloads:true, ...options});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(url, {waitUntil:'networkidle'});
  await page.locator('main[aria-busy="false"]').waitFor();
  return {context, page, errors, engine};
}
async function openLanguages(page){const picker=page.locator('.language-selector');if(!await picker.evaluate(e=>e.open))await picker.locator('summary').click();const box=await picker.locator('.language-inner').boundingBox();assert.ok(box&&box.x>=-1&&box.x+box.width<=page.viewportSize().width+1,'Sprachauswahl außerhalb des Bildschirms');}
const mainText = page => page.evaluate(() => document.querySelector('main')?.innerText || '');
// Mobile browsers widen the layout viewport (and zoom out) when content is too wide, so compare with the
// device width rather than window.innerWidth.
const overflowX = page => page.evaluate(vw => Math.max(document.documentElement.scrollWidth, window.innerWidth) - vw, page.viewportSize().width);
const SECTIONS = ['Start','News','Termine','Familie','Service','Mehr'];
test('Ordnung: Zehnerlisten, vollständige Suche, Kategorien und wachsende Überschriften',async()=>{
 const {context,page}=await open(PROFILES[1],base,{serviceWorkers:'block'});
 try{
  await page.clock.install({time:new Date('2026-12-22T11:00:00+01:00')});
  await page.goto(base+'?bereich=news',{waitUntil:'networkidle'});await page.locator('main[aria-busy="false"]').waitFor();
  assert.equal(await page.locator('#news-list > .news-card').count(),10);
  await page.locator('button[aria-controls="news-list"]').click();
  assert.equal(await page.locator('#news-list > .news-card').count(),20);
  await page.goto(base+'?bereich=archive',{waitUntil:'networkidle'});await page.locator('main[aria-busy="false"]').waitFor();
  assert.equal(await page.locator('#news-list > .news-card').count(),10);
  const old=JSON.parse(fs.readFileSync(path.join(root,'articles.json'),'utf8')).at(-1);
  await search(page,old.title);await page.locator('#news-list').getByRole('heading',{name:old.title,exact:true}).waitFor();
  await go(page,'Familie');assert.equal(await page.locator('.family-offer').count(),10);
  await page.locator('button[aria-controls="family-offers"]').click();assert.ok(await page.locator('.family-offer').count()>10);
  await page.getByRole('button',{name:'Schule, Kita & OGS',exact:true}).click();
  for(const id of ['abc-schulen','abc-kitas','abc-ogs'])await page.locator('#'+id+'[open]').waitFor();
  await page.goto(base+'?bereich=outings',{waitUntil:'networkidle'});await page.locator('main[aria-busy="false"]').waitFor();
  assert.equal(await page.locator('.outing-card').count(),10);
  const filters=await page.locator('.family-guide .local-filters').boundingBox(),photos=await page.locator('.verl-photo-section').boundingBox();
  assert.ok(filters.y<photos.y);
  await page.locator('button[aria-controls="outing-list"]').click();assert.ok(await page.locator('.outing-card').count()>10);
  await go(page,'Service');assert.equal(await page.locator('.service-shortcuts').count(),0);
  assert.equal(await page.locator('.sub-nav button').filter({hasText:'Räume & Säle mieten'}).count(),0);
  await page.goto(base+'?bereich=rooms',{waitUntil:'networkidle'});await page.locator('.opening-section').waitFor();
  assert.equal(await page.locator('.directory-controls select').first().inputValue(),'Räume & Säle mieten');
  await page.goto(base+'?bereich=restaurants',{waitUntil:'networkidle'});await page.locator('.opening-section').waitFor();
  assert.equal(await page.locator('.directory-controls select').first().inputValue(),'Essen & Trinken');
  await page.goto(base,{waitUntil:'networkidle'});await page.locator('main[aria-busy="false"]').waitFor();
  const selectors=['.intro h1','.today-overview h2','.today-overview h3'];
  const sizes=()=>Promise.all(selectors.map(s=>page.locator(s).first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize))));
  const normal=await sizes();await page.locator('.font-size-icon').click();
  await page.waitForFunction(()=>!!document.querySelector('.today-overview h2')?.style.fontSize);
  const large=await sizes();for(let i=0;i<normal.length;i++)assert.ok(large[i]>normal[i],selectors[i]);
  assert.ok(await overflowX(page)<=1);
  await page.goto(base+'?bereich=outings&lang=ru',{waitUntil:'networkidle'});
  await page.locator('main[aria-busy="false"]').waitFor();
  await page.getByRole('heading',{name:'Верль в фотографиях',exact:true}).waitFor();
  await page.goto(base+'?bereich=openings&lang=ru',{waitUntil:'networkidle'});
  await page.locator('main[aria-busy="false"]').waitFor();
  await page.getByText('Официальные справочники и экстренная помощь',{exact:true}).waitFor();
 }finally{await context.close()}
});

test('Termine: Wechselansicht verborgen, automatische Aktualisierung weiter aktiv',async()=>{
 const {context,page}=await open(PROFILES[1],base,{serviceWorkers:'block'});
 try{
  await page.clock.install({time:new Date('2026-12-22T11:00:00+01:00')});
  const feedRequest=r=>{const u=new URL(r.url());return u.pathname.endsWith('/event-tips.json')&&!u.search;};
  const initialFeed=page.waitForRequest(feedRequest);
  await page.goto(base+'?bereich=events',{waitUntil:'networkidle'});await initialFeed;
  assert.equal(await page.locator('.event-stream').count(),0);
  assert.equal(await page.locator('.events-appointments .event-card').count(),10);
  await page.locator('button[aria-controls="events-list"]').click();
  assert.equal(await page.locator('.events-appointments .event-card').count(),20);
  await page.getByRole('button',{name:'Dieses Wochenende',exact:true}).click();
  assert.equal(await page.locator('.events-appointments .event-card').count(),1);
  assert.equal(await page.getByText('Eintritt & Preise · nicht bestätigt',{exact:true}).count(),0);
  const refresh=page.waitForRequest(feedRequest);await page.clock.fastForward(60*60*1000+1000);await refresh;
 }finally{await context.close()}
});
test('Start/Kopf: wichtige zwei Hinweise, externe Abfallhilfe und Suche nur auf Wunsch',async()=>{
 const {context,page}=await open(PROFILES[1],base,{serviceWorkers:'block'});
 try{
  await page.clock.install({time:new Date('2026-12-22T11:00:00+01:00')});
  await page.goto(base,{waitUntil:'networkidle'});await page.locator('main[aria-busy="false"]').waitFor();
  const important=page.locator('section[aria-labelledby="home-soon-heading"]');
  assert.equal(await important.locator('li').count(),2);
  assert.equal(await page.locator('.today-overview > .section-heading + .home-soon').count(),1);
  await important.getByRole('button',{name:'Alle anzeigen',exact:true}).click();
  assert.ok(await important.locator('li').count()>2);
  assert.equal(await page.locator('.today-overview .overview-event').filter({hasText:'Wochenmarkt'}).count(),0);
  assert.equal(await page.getByRole('heading',{name:'Nächste Müllabfuhr',exact:true}).count(),0);
  assert.ok(await page.locator('.home-waste-link').getByRole('link',{name:'Abfallkalender der Stadt'}).isVisible());
  assert.equal(await page.locator('.home-direct button').count(),8);
  assert.equal((await page.locator('.home-direct button').last().innerText()).trim(),'Mehr');
  assert.equal(await page.getByText('Stand der Nachrichten',{exact:true}).count(),0);
  await go(page,'Service');assert.equal(await page.locator('#global-search-input').count(),0);
  assert.equal(await page.locator('.thumb-bar .sub-nav').count(),1);
  await search(page,'Schule');
  await page.locator('.app-search-grid button').filter({hasText:'Schulen'}).first().click();
  await page.locator('#abc-schulen[open]').waitFor();
  await page.locator('.app-back-button').click();
  await page.locator('#global-search-input').waitFor();assert.equal(await page.locator('#global-search-input').inputValue(),'Schule');
 }finally{await context.close()}
});
test('Abnahme: 375/402 px, Deutsch/Russisch und Aa ohne Seitenüberbreite',async()=>{
 for(const width of [375,402])for(const language of ['de','ru'])for(const large of [false,true]){
  const profile={...PROFILES[0],device:{...PROFILES[0].device,viewport:{width,height:width===375?667:874}}};
  // This matrix measures rendered routes; real menu clicks and offline startup have separate tests.
  const {context,page,errors}=await open(profile,base+'?lang='+language,{serviceWorkers:'block'});
  try{
   if(large)await page.locator('.header-actions .font-size-icon').click();
   for(const area of ['today','events','help','openings','pools','family','outings','services','more','news','archive']){
    await page.evaluate(area=>{history.replaceState(null,'','?bereich='+area+'&lang='+document.documentElement.lang);dispatchEvent(new PopStateEvent('popstate'));},area);
    await page.locator('main[data-area="'+area+'"]').waitFor();
    await page.locator('main[aria-busy="false"]').waitFor();
    await page.waitForLoadState('networkidle');
    await page.locator('html[lang="'+language+'"]').waitFor();
    assert.equal(await page.locator('.app.font-large').count(),large?1:0);
    assert.ok(await overflowX(page)<=1,`${width} ${language} Aa=${large} ${area}`);
   }
   assert.deepEqual(errors,[]);
  }finally{await context.close()}
 }
});
const navButton = (page, label) => page.locator('nav.mobile-main-nav:visible, nav.main-nav:visible').first().getByRole('button', {name: label, exact: true});
// Emulated mobile browsers resize the viewport while scrolling (collapsing address bar), which can make
// clicks on the fixed bottom bar miss. Real taps hit where the user sees the button, so tap at the top.
async function go(page, label) { await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(150); await navButton(page, label).click(); await page.waitForTimeout(350); }

for (const profile of PROFILES) {
  test(`${profile.name}: alle Hauptbereiche ohne Fehler und ohne seitlichen Überlauf`, async () => {
    const {context, page, errors, engine} = await open(profile);
    try {
      for (const label of SECTIONS) {
        await go(page, label);
        assert.ok((await mainText(page)).trim().length > 80, `${label}: Inhalt fehlt (${engine})`);
        assert.ok(await overflowX(page) <= 1, `${label}: seitlicher Überlauf (${engine})`);
      }
      assert.deepEqual(errors, [], `JavaScript-Fehler (${engine})`);
    } finally { await context.close(); }
  });
}

test('große Schrift: Startseite und Rubriken ohne Überlauf, Einstellung bleibt gespeichert', async () => {
  const profile = PROFILES[1];
  // Font persistence is tested independently of first service-worker activation.
  // The offline test below exercises the active worker and cached startup.
  const {context, page} = await open(profile,base,{serviceWorkers:'block'});
  try {
    await page.getByRole('button', {name: /Schrift/i}).first().click();
    await page.waitForTimeout(300);
    const large = () => page.evaluate(() => document.querySelector('.app')?.classList.contains('font-large'));
    if (!(await large())) { await page.getByText(/groß/i).last().click(); await page.waitForTimeout(300); }
    assert.ok(await large(), 'große Schrift nicht aktiv');
    await page.reload({waitUntil:'networkidle'});
    assert.ok(await large(), 'große Schrift nach Neuladen verloren');
    for (const label of SECTIONS) {
      await go(page, label);
      assert.ok(await overflowX(page) <= 1, `${label}: seitlicher Überlauf bei großer Schrift`);
    }
    const tiles = await page.evaluate(() => [...document.querySelectorAll('.home-direct button')].filter(b => b.scrollWidth > b.clientWidth + 1).length);
    assert.equal(tiles, 0, 'Startkacheln laufen über');
  } finally { await context.close(); }
});

// Mandatory search cases from section 18 of the master prompt: term -> text that must be among the hits.
const SEARCHES = [
  ['dostehaus', 'Droste-Haus'], ['drsotehaus', 'Droste-Haus'], ['Droste Haus', 'Droste-Haus'],
  ['ewims', 'Evim’s'], ['evims', 'Evim’s'], ['bibiliothek', 'Bibliothek Verl'], ['библиотека', 'Bibliothek Verl'],
  ['Kompost', 'Gartenabfallannahme Marienstraße'], ['Grünschnitt', 'Gartenabfallannahme Marienstraße'],
  ['Rasenschnitt', 'Gartenabfallannahme Marienstraße'], ['Marienstraße', 'Gartenabfallannahme Marienstraße'],
  ['Laub', 'Gartenabfallannahme Marienstraße'], ['Abfallkalender', 'Abfallkalender'], ['Wertstoffhof', 'Wertstoffhof Verl'],
  ['Apotheke', 'Apotheke'], ['Friseur', 'Friseur'], ['Räume mieten', 'Räume & Säle mieten'], ['Secondhand', 'Secondhand'],
  ['FLY', /fly/i], ['SC Verl', 'Tabelle, Spielplan'], ['Hallenbad', 'Hallenbad & Freibad'], ['Freibad', 'Hallenbad & Freibad'],
  ['Stadtarchiv', 'Stadtgeschichte & Archiv'], ['Stadtgeschichte', 'Stadtgeschichte & Archiv'],
];
async function search(page, term) {
  if(!await page.locator('#global-search-input').isVisible())await page.locator('header button:has(svg.lucide-search)').click();
  const input = page.locator('#global-search-input');
  await input.fill(term);
  await input.press('Enter');
  await page.waitForTimeout(400);
  return page.evaluate(() => document.querySelector('.app-search-results')?.innerText || '');
}

test('Pflicht-Suchbegriffe finden den richtigen Treffer', async () => {
  const {context, page} = await open(PROFILES[2]);
  try {
    const failed = [];
    for (const [term, expected] of SEARCHES) {
      await page.goto(base, {waitUntil:'networkidle'});
      await page.locator('main[aria-busy="false"]').waitFor();
      const hits = await search(page, term);
      const ok = typeof expected === 'string' ? hits.includes(expected) : expected.test(hits);
      if (!ok) failed.push(`${term} → ${hits.slice(0, 120).replace(/\s+/g, ' ')}`);
    }
    assert.deepEqual(failed, []);
  } finally { await context.close(); }
});

test('Hauptsuche zeigt passende Stadtthemen kompakt unter den App-Treffern', async () => {
  const {context, page, errors} = await open(PROFILES[2]);
  try {
    await search(page, 'Personalausweis');
    const city = page.locator('.city-search-results-compact');
    assert.ok(await city.isVisible(), 'Stadt-Treffer fehlen in der Hauptsuche');
    assert.ok((await city.innerText()).includes('Personalausweis'));
    assert.ok(await city.locator('.city-result').count() <= 3, 'mehr als drei Stadt-Treffer sichtbar');
    await search(page, 'xyzqqq');
    assert.equal(await page.locator('.city-search-results').count(), 0);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('Reisepass-Checkliste ist über Service und die mobile Suche erreichbar', async () => {
  const {context, page, errors} = await open(PROFILES[1]);
  try {
    await go(page, 'Service');
    const card = page.locator('#service-passport');
    const toggle = page.locator('details').filter({has: card}).locator('summary');
    await toggle.click();
    assert.ok(await card.isVisible());
    assert.match(await card.innerText(), /keine Kinderreisepässe mehr ausgestellt oder verlängert/);
    for (const id of ['44','17']) {
      assert.equal(await card.locator('a[href="https://www.verl.de/serviceportal?ansicht=dienstleistung&eintrag='+id+'"]').count(), 1);
    }
    assert.ok(await overflowX(page) <= 1);
    await page.goto(base, {waitUntil:'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    await search(page, 'Kinderreisepass');
    assert.ok(await page.locator('#search-passport').isVisible());
    assert.equal(await page.locator('#search-id-card').count(), 0);
    await search(page, 'Familienpass');
    assert.equal(await page.locator('#search-passport').count(), 0);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('Verl von A bis Z: Suchtreffer öffnet den Eintrag, Mehr verlinkt die Übersicht', async () => {
  const {context, page, errors} = await open(PROFILES[0]);
  try {
    await search(page, 'Gottesdienst');
    await page.locator('.app-search-results button').filter({hasText: 'Kirchen & Gottesdienste'}).first().click();
    await page.waitForTimeout(900);
    const entry = page.locator('#abc-kirchen');
    assert.ok(await entry.evaluate(d => d.open), 'Eintrag nicht geöffnet');
    const box = await entry.boundingBox();
    assert.ok(box && box.y >= 0 && box.y < page.viewportSize().height * 0.6, `Eintrag nicht im Blick (y=${box?.y})`);
    assert.ok(await entry.locator('a[href^="https://"]').count() >= 2);
    await page.goto(base + '?bereich=more', {waitUntil: 'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    await page.locator('.more-list button').filter({hasText: 'Verl von A bis Z'}).click();
    await page.waitForTimeout(500);
    assert.ok(await page.locator('.abc-entry').count() >= 15);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), 'horizontaler Überlauf');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('Bereichsnamen stehen vor Einzeltreffern (Hallenbad, SC Verl)', async () => {
  const {context, page} = await open(PROFILES[2]);
  try {
    for (const [term, first] of [['Hallenbad','Hallenbad & Freibad'],['SC Verl','SC Verl'],['Abfallkalender','Dein Abfallkalender']]) {
      await page.goto(base, {waitUntil:'networkidle'});
      await page.locator('main[aria-busy="false"]').waitFor();
      await search(page, term);
      const top = await page.locator('.app-search-results .app-search-grid > *').first().innerText();
      assert.ok(top.includes(first), `${term}: erster Treffer ist „${top.replace(/\s+/g,' ')}“`);
    }
  } finally { await context.close(); }
});

test('„ewims“ öffnet die Karte von Evim’s und zeigt sie im sichtbaren Bereich', async () => {
  const {context, page} = await open(PROFILES[0]);
  try {
    await search(page, 'ewims');
    await page.locator('.app-search-results button').filter({hasText: 'Evim’s'}).first().click();
    await page.waitForTimeout(1200);
    const card = page.locator('[data-place]').filter({hasText: 'Evim’s'}).first();
    assert.ok(await card.locator('details.opening-entry').evaluate(d => d.open), 'Karte nicht geöffnet');
    const box = await card.boundingBox();
    const height = page.viewportSize().height;
    assert.ok(box && box.y >= 0 && box.y < height * 0.6, `Karte nicht im Blick (y=${box?.y})`);
  } finally { await context.close(); }
});

test('News: Zeitraumfilter grenzt ein, bleibt ohne Überlauf, Quellenhinweis nennt den stündlichen Abruf', async () => {
  const {context, page, errors} = await open(PROFILES[1]);
  try {
    await go(page, 'News');
    const cards = () => page.locator('.news-grid > *').count();
    const period = page.locator('select.news-period');
    assert.ok(await period.isVisible(), 'Zeitraumauswahl fehlt');
    assert.equal(await period.inputValue(), '30', 'News sollen standardmäßig die letzten 30 Tage zeigen');
    const month = await cards();
    assert.ok(await page.getByRole('button', {name: /Zum Nachrichtenarchiv/}).isVisible(), 'Hinweis auf das Archiv fehlt');
    await period.selectOption('Alle');
    const all = await cards();
    await period.selectOption('7');
    const week = await cards();
    assert.ok(all > 0 && week <= month && month <= all, `Zeitraum grenzt nicht ein (${all}/${month}/${week})`);
    assert.ok(await overflowX(page) <= 1, 'seitlicher Überlauf mit Zeitraumfilter');
    await period.selectOption('Alle');
    assert.equal(await cards(), all);
    assert.match(await mainText(page), /stündlich automatisch übernommen/);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('keine Treffer: verständliche Meldung und Suche zurücksetzen', async () => {
  const {context, page} = await open(PROFILES[2]);
  try {
    await search(page, 'xyzqqq');
    assert.match(await mainText(page), /Keine passenden Inhalte gefunden/);
    assert.equal(await page.locator('.city-no-results a[href="https://www.verl.de/wirtschaft-arbeit/branchenverzeichnis.html"]').count(), 1, 'Hinweis auf das Branchenverzeichnis der Stadt fehlt');
    await page.getByRole('button', {name: 'Suche zurücksetzen'}).first().click();
    assert.equal(await page.locator('#global-search-input').inputValue(), '');
  } finally { await context.close(); }
});

test('Zurück-Funktion des Browsers führt zur vorherigen App-Ansicht', async () => {
  const {context, page} = await open(PROFILES[2]);
  try {
    await go(page, 'News');
    await go(page, 'Familie');
    await page.goBack({waitUntil:'networkidle'});
    await page.waitForTimeout(300);
    assert.equal(await navButton(page, 'News').getAttribute('aria-current'), 'page');
  } finally { await context.close(); }
});

test('Nach-oben-Knopf erscheint beim Scrollen und bringt nach oben', async () => {
  const {context, page} = await open(PROFILES[2], base + '?bereich=news');
  try {
    await page.mouse.wheel(0, 2500);
    await page.evaluate(() => window.scrollTo(0, 2500));
    await page.waitForTimeout(300);
    const button = page.locator('#scroll-to-top');
    assert.ok(await button.isVisible(), 'Nach-oben-Knopf nicht sichtbar');
    await button.click();
    await page.waitForFunction(() => window.scrollY < 10, null, {timeout: 4000});
  } finally { await context.close(); }
});

test('Russisch: Oberfläche übersetzt, Sprache bleibt nach Neuladen erhalten', async () => {
  const {context, page} = await open(PROFILES[0]);
  try {
    await openLanguages(page);await page.getByRole('button', {name: 'Русский'}).click();
    await page.waitForFunction(() => !document.body.innerText.includes('Kein offizielles Angebot der Stadt Verl'), null, {timeout: 8000});
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'ru');
    await page.reload({waitUntil:'networkidle'});
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'ru');
    const nav = await page.locator('nav:visible').first().innerText();
    assert.match(nav, /Главная/);
    assert.match(nav, /Новости/);
    await page.goto(base + '?bereich=events', {waitUntil:'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    // The rotating view and its hourly-update caption are intentionally hidden.
    // Check the visible appointment heading; the separate feed test proves hourly updates.
    await page.locator('.events-appointments').getByRole('heading', {name:'Ближайшие даты', exact:true}).waitFor({timeout:8000});
    assert.equal(await page.locator('.event-stream').count(),0);
  } finally { await context.close(); }
});

// Englisch, Türkisch und Arabisch (Etappe 4). Türkisch und Arabisch sind als Vorschau gekennzeichnet und
// übersetzen nur Menüs; Arabisch läuft von rechts nach links. Inhalte ohne Übersetzungspaket bleiben deutsch.
const MORE_LANGUAGES = [
  {code:'en', dir:'ltr', nav:['Home','News','Events','Family','Services','More'], notice:'Not an official service of the town of Verl.'},
  {code:'tr', dir:'ltr', nav:['Ana sayfa','Haberler','Takvim','Aile','Hizmetler','Daha fazla'], notice:'Verl Belediyesi’nin resmî bir hizmeti değildir.', preview:'Önizleme: Menüler ve düğmeler Türkçe'},
  {code:'ar', dir:'rtl', nav:['الرئيسية','الأخبار','الفعاليات','العائلة','الخدمات','المزيد'], notice:'ليس خدمة رسمية من مدينة فيرل.', preview:'نسخة تجريبية: القوائم والأزرار بالعربية'},
];
for (const lang of MORE_LANGUAGES) {
  test(`Sprache ${lang.code}: Auswahl, Richtung, Navigation ohne Überlauf, bleibt nach Neuladen erhalten`, async () => {
    const {context, page, errors, engine} = await open(PROFILES[1]);
    try {
      await openLanguages(page);await page.locator('select.language-more').selectOption(lang.code);
      await page.waitForFunction(code => document.documentElement.lang === code, lang.code, {timeout: 8000});
      assert.equal(await page.evaluate(() => document.documentElement.dir), lang.dir);
      await page.waitForFunction(t => document.body.innerText.includes(t), lang.notice, {timeout: 8000});
      // Türkisch/Arabisch: Vorschau-Hinweis, Inhalte bleiben deutsch (kein maschinelles Inhaltspaket).
      if (lang.preview) {
        await openLanguages(page);await page.locator('.translation-info-button').click();
        const dialog = page.locator('.language-modal-backdrop[open]');
        await dialog.waitFor();
        assert.ok((await dialog.innerText()).includes(lang.preview), `${lang.code}: Vorschau-Hinweis fehlt`);
        await dialog.locator('.language-close').click();
      }
      for (const [i, label] of lang.nav.entries()) {
        await go(page, label);
        assert.ok((await mainText(page)).trim().length > 80, `${lang.code}/${SECTIONS[i]}: Inhalt fehlt (${engine})`);
        assert.ok(await overflowX(page) <= 1, `${lang.code}/${SECTIONS[i]}: seitlicher Überlauf (${engine})`);
      }
      await page.reload({waitUntil:'networkidle'});
      assert.equal(await page.evaluate(() => document.documentElement.lang), lang.code);
      assert.equal(await page.evaluate(() => document.documentElement.dir), lang.dir);
      await openLanguages(page);await page.getByRole('button', {name: 'Deutsch'}).click();
      await page.waitForFunction(() => document.documentElement.lang === 'de' && document.documentElement.dir === 'ltr', null, {timeout: 8000});
      await page.waitForFunction(() => /Termine/.test(document.querySelector('nav.mobile-main-nav')?.innerText || ''), null, {timeout: 8000});
      assert.deepEqual(errors, [], `JavaScript-Fehler (${engine})`);
    } finally { await context.close(); }
  });
}

test('Kalenderexport: ICS-Datei mit Termin, Zeitzone und Erinnerung', async () => {
  const {context, page} = await open(PROFILES[2], base + '?bereich=events');
  try {
    // The last listed event lies furthest ahead, so a reminder one day before is still possible
    // (for events later today the app correctly refuses reminders that would lie in the past).
    await page.getByRole('button', {name: 'In Kalender eintragen'}).last().click();
    const dialog = page.locator('dialog[open]');
    await dialog.getByLabel('Wann möchtest du erinnert werden?').selectOption({label: 'An einem Tag vorher'});
    const [download] = await Promise.all([
      page.waitForEvent('download', {timeout: 8000}),
      dialog.getByRole('button', {name: /Kalenderdatei/}).click(),
    ]);
    assert.match(download.suggestedFilename(), /\.ics$/);
    const ics = fs.readFileSync(await download.path(), 'utf8');
    assert.match(ics, /^BEGIN:VCALENDAR/m);
    assert.match(ics, /^BEGIN:VEVENT/m);
    assert.match(ics, /^DTSTART(;TZID=Europe\/Berlin|;VALUE=DATE)?:\d{8}/m);
    assert.match(ics, /^BEGIN:VALARM/m);
    assert.match(ics, /^TRIGGER;VALUE=DATE-TIME:\d{8}T\d{6}Z/m);
    assert.match(ics, /^END:VCALENDAR/m);
  } finally { await context.close(); }
});

// Abfallkalender mit erfundenen Testdaten (die echten Stadtdaten liegen nicht im Repository).
async function openWaste(profile, {large = false, available = true} = {}) {
  const engine = browsers[profile.engine] ? profile.engine : 'chromium';
  const {defaultBrowserType, ...device} = profile.device;
  const context = await browsers[engine].newContext({...device, locale:'de-DE', timezoneId:'Europe/Berlin', acceptDownloads:true, serviceWorkers:'block'});
  const today = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Berlin'}).format(new Date());
  const requests = [];
  await context.route('**/abfall.json*', route => { requests.push(route.request().url()); return available ? route.fulfill({status:200, contentType:'application/json', body:JSON.stringify(wasteFixture(today))}) : route.fulfill({status:404, body:''}); });
  if (large) await context.addInitScript(() => { try { localStorage.setItem('verl-large', 'true'); } catch {} });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(base + '?bereich=waste', {waitUntil:'networkidle'});
  await page.locator('main[aria-busy="false"]').waitFor();
  return {context, page, errors, requests};
}
const suggestion = (page, name) => page.locator('.waste-suggestion').filter({hasText: name}).first();

test('Abfallkalender: Straße eintippen, Vorschlag antippen, Leerungen, Export mit Erinnerung, Auswahl gemerkt (schmal, große Schrift)', async () => {
  const {context, page, errors, requests} = await openWaste(PROFILES[1], {large: true});
  try {
    assert.ok(await page.evaluate(() => document.querySelector('.app')?.classList.contains('font-large')), 'große Schrift nicht aktiv');
    await page.locator('#waste-street-input').fill('bahnhofstr');
    await suggestion(page, 'Bahnhofstraße').click();
    await page.locator('.waste-district').filter({hasText: '3'}).waitFor({timeout: 5000});
    assert.equal(await page.locator('#waste-house-input').count(), 0, 'eindeutige Straße fragt nicht nach der Hausnummer');
    await page.locator('.waste-next h2').waitFor({timeout: 5000});
    assert.ok((await page.locator('.waste-next-bins').innerText()).trim().length > 0);
    assert.ok(await overflowX(page) <= 1, 'horizontaler Überlauf');
    for (const url of requests) assert.doesNotMatch(url, /bahnhof/i, 'Eingabe darf nicht übertragen werden');

    await page.locator('.waste-next').getByRole('button', {name: 'In Kalender eintragen'}).click();
    const dialog = page.locator('dialog[open]');
    await dialog.getByLabel('Wann möchtest du erinnert werden?').selectOption({label: 'An einem Tag vorher'});
    const [download] = await Promise.all([
      page.waitForEvent('download', {timeout: 8000}),
      dialog.getByRole('button', {name: /Kalenderdatei/}).click(),
    ]);
    const ics = fs.readFileSync(await download.path(), 'utf8');
    assert.match(ics, /^SUMMARY:(Restmüll|Biotonne|Papiertonne|Gelbe Tonne) rausstellen/m);
    assert.match(ics, /^DTSTART;VALUE=DATE:\d{8}/m);
    assert.match(ics, /^BEGIN:VALARM/m);
    assert.match(ics, /^TRIGGER;VALUE=DATE-TIME:\d{8}T\d{6}Z/m);
    await page.keyboard.press('Escape');

    await page.getByLabel('Auswahl auf diesem Gerät merken').check();
    await page.reload({waitUntil: 'networkidle'});
    await page.locator('.waste-chosen-street').filter({hasText: 'Bahnhofstraße'}).waitFor({timeout: 5000});
    await page.locator('.waste-district').filter({hasText: '3'}).waitFor({timeout: 5000});
    await go(page, 'Start');
    await page.locator('.today-overview').filter({hasText: 'Bahnhofstraße'}).waitFor({timeout: 5000});
    assert.doesNotMatch(await page.locator('.today-overview article').first().innerText(), /Wähle deine Straße/);
    assert.equal(await page.locator('.home-waste-link').count(), 0, 'mit eigenen Daten steht die Abholung statt des externen Links da');
    await page.locator('.home-direct').getByRole('button',{name:'Abfall',exact:true}).click();
    await page.locator('.waste-chosen-street').filter({hasText:'Bahnhofstraße'}).waitFor({timeout:5000});
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('Abfallkalender: geteilte Straße fragt nach der Hausnummer und rät bei Lücken nicht', async () => {
  const {context, page, errors} = await openWaste(PROFILES[1], {large: true});
  try {
    await page.locator('#waste-street-input').fill('Sendweg');
    await suggestion(page, 'Sendweg').click();
    await page.locator('#waste-house-input').waitFor({timeout: 5000});
    assert.equal(await page.locator('.waste-next').count(), 0, 'ohne Hausnummer keine Termine');
    await page.locator('#waste-house-input').fill('120');
    await page.getByRole('button', {name: 'Termine anzeigen'}).click();
    await page.getByText('Kein eindeutiger Abfuhrbezirk.').waitFor({timeout: 5000});
    assert.equal(await page.locator('.waste-next').count(), 0, 'unklare Zuordnung zeigt keine Termine');
    await page.locator('#waste-house-input').fill('141');
    await page.getByRole('button', {name: 'Termine anzeigen'}).click();
    await page.locator('.waste-district').filter({hasText: '3'}).waitFor({timeout: 5000});
    await page.locator('.waste-next h2').waitFor({timeout: 5000});
    assert.equal(await page.getByLabel('Auswahl auf diesem Gerät merken').isChecked(), false, 'Merken ist freiwillig');
    await page.reload({waitUntil: 'networkidle'});
    assert.equal(await page.locator('.waste-chosen-street').count(), 0, 'ohne Merken bleibt nach dem Neuladen nichts gespeichert');
    await page.locator('#waste-street-input').fill('Sendweg 300');
    await suggestion(page, 'Sendweg').click();
    await page.locator('.waste-district').filter({hasText: '4'}).waitFor({timeout: 5000});
    assert.ok(await overflowX(page) <= 1, 'horizontaler Überlauf');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('Abfallkalender: gespeicherte Einrichtungsdatei mit Straße wird in die Straßensuche übernommen', async () => {
  // Alter Stand eines Geräts: private Einrichtungsdatei mit gewählter Straße, öffentliche Daten abgeschaltet.
  const today = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Berlin'}).format(new Date());
  const f = wasteFixture(today);
  const streets = f.streets.map((s, i) => ({id: i + 1, name: s.name, district: s.district}));
  const pack = {format:'Verl kompakt – Private Abfuhrdaten 1', data:{streets, dates:f.dates, through:f.through, checkedAt:f.checkedAt}};
  const saved = JSON.stringify({text:JSON.stringify(pack), streetId:String(streets.find(s => s.name === 'Bahnhofstraße').id), rhythm:'2', updatedAt:Date.now() - 86400000});
  const profile = PROFILES[1], engine = browsers[profile.engine] ? profile.engine : 'chromium';
  const {defaultBrowserType, ...device} = profile.device;
  const context = await browsers[engine].newContext({...device, locale:'de-DE', timezoneId:'Europe/Berlin', serviceWorkers:'block'});
  await context.route('**/abfall.json*', route => route.fulfill({status:404, body:''}));
  await context.addInitScript(value => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('verl-private-waste-v1', value); sessionStorage.setItem('seeded', '1'); } }, saved);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  try {
    await page.goto(base + '?bereich=waste', {waitUntil:'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    await page.locator('.waste-chosen-street').filter({hasText: 'Bahnhofstraße'}).waitFor({timeout: 5000});
    await page.locator('.waste-district').filter({hasText: '3'}).waitFor({timeout: 5000});
    await page.locator('.waste-next h2').waitFor({timeout: 5000});
    assert.equal(await page.getByLabel('Auswahl auf diesem Gerät merken').isChecked(), true, 'bisher gespeicherte Auswahl bleibt gemerkt');
    await page.reload({waitUntil:'networkidle'});
    await page.locator('.waste-chosen-street').filter({hasText: 'Bahnhofstraße'}).waitFor({timeout: 5000});
    await go(page, 'Start');
    await page.locator('.today-overview').filter({hasText: 'Bahnhofstraße'}).waitFor({timeout: 5000});
    assert.doesNotMatch(await page.locator('.today-overview article').first().innerText(), /Wähle deine Straße/);
    assert.equal(await page.locator('.home-waste-link').count(), 0, 'mit eigenen Daten steht die Abholung statt des externen Links da');
    await page.locator('.home-direct').getByRole('button',{name:'Abfall',exact:true}).click();
    await page.locator('.waste-chosen-street').filter({hasText:'Bahnhofstraße'}).waitFor({timeout:5000});
    assert.ok(await page.getByLabel('Auswahl auf diesem Gerät merken').isChecked());
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('Abfallkalender: unbekannte Straße und noch nicht freigeschaltete Daten', async () => {
  let {context, page, errors} = await openWaste(PROFILES[1]);
  try {
    await page.locator('#waste-street-input').fill('Zypressenpfad');
    await page.getByText('Keine passende Straße gefunden.').waitFor({timeout: 5000});
    assert.equal(await page.locator('.waste-suggestion').count(), 0);
    assert.equal(await page.locator('.waste-next').count(), 0);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
  ({context, page, errors} = await openWaste(PROFILES[1], {available: false}));
  try {
    await page.getByText('Abfuhrtermine noch nicht in der App').waitFor({timeout: 5000});
    assert.ok(await page.getByRole('link', {name: 'Abfallkalender der Stadt'}).count() >= 1);
    assert.equal(await page.locator('#waste-street-input').count(), 0);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Ortskarte, Termin und Kurs mit erfundenen Testdaten (relativ zu heute), damit der Test nicht vom
// stündlich wechselnden echten Datenstand abhängt.
test('Auf einen Blick: Ortskarte mit Sonderzeiten, Termin mit Preis, Kurs mit Kalenderexport (schmal, große Schrift)', async () => {
  const profile = PROFILES[1];
  const engine = browsers[profile.engine] ? profile.engine : 'chromium';
  const {defaultBrowserType, ...device} = profile.device;
  const context = await browsers[engine].newContext({...device, locale:'de-DE', timezoneId:'Europe/Berlin', acceptDownloads:true, serviceWorkers:'block'});
  const today = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Berlin'}).format(new Date());
  const plus = n => { const d = new Date(today + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const DAYS = ['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'];
  const weekday = s => DAYS[(new Date(s + 'T12:00:00Z').getUTCDay() + 6) % 7];
  const ddmm = s => s.slice(8, 10) + '.' + s.slice(5, 7) + '.';
  const now = new Date().toISOString(), start = plus(8);
  const json = (route, data) => route.fulfill({status:200, contentType:'application/json', body:JSON.stringify(data)});
  await context.route('**/live.json*', async route => {
    const data = await (await route.fetch({url: base + 'live.json?t=' + Date.now()})).json();
    data.events = [...(data.events || []), {id:'test-konzert', title:'Testkonzert Verl kompakt', date:plus(6), time:'18:00', location:'Testhalle Verl', organizer:'Testverein', url:'https://example.org/', category:'Kultur', source:'Stadt Verl', checkedAt:now}];
    data.tvCourses = {...(data.tvCourses || {}), offers:[...(data.tvCourses?.offers || []), {id:'test-kurs', provider:'TV Verl', kind:'course', title:'Testkurs Verl kompakt', category:'Sportkurse', sourceURL:'https://example.org/', programURL:'https://example.org/', checkedAt:now, minAge:6, maxAge:10, ageLabel:'6-10 Jahre', startDate:start, endDate:plus(50), weekday:weekday(start), time:'16:00–17:00', weekly:[{weekday:weekday(start), from:'16:00', to:'17:00', location:'Testhalle Verl'}], sessions:6, location:'Testhalle Verl', bookingStatus:'available', scheduleStatus:'upcoming'}]};
    return json(route, data);
  });
  await context.route('**/event-prices.json*', route => json(route, {items:[{id:'test-preis', eventMatch:'Testkonzert Verl kompakt', sourceURL:'https://example.org/', checkedAt:now, free:false, regular:{adultEUR:12, childEUR:0}, validFrom:plus(6), validUntil:plus(6)}]}));
  await context.route('**/opening-hours.json*', async route => {
    const data = await (await route.fetch({url: base + 'opening-hours.json?t=' + Date.now()})).json();
    const day = [['08:00', '18:00']];
    data.items = [...(data.items || []), {id:'testladen', title:'Testladen Verl kompakt', address:'Teststraße 1, 33415 Verl', category:'Lebensmittel', sourceURL:'https://example.org/', week:[day, day, day, day, day, [['08:00', '13:00']], []], specialHours:[{date:plus(3), ranges:[]}, {date:plus(4), ranges:[]}, {date:plus(10), ranges:[['10:00', '12:00']]}], checkedAt:now, status:'ok', attemptedAt:now}];
    return json(route, data);
  });
  await context.addInitScript(() => { try { localStorage.setItem('verl-large', 'true'); } catch {} });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  try {
    // Termin: Datum, Ort und bestätigter Preis direkt auf der Karte; Kalenderexport bleibt in der App.
    await page.goto(base + '?bereich=events', {waitUntil:'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    await search(page,'Testkonzert Verl kompakt');
    const event = page.locator('main .event-card').filter({hasText:'Testkonzert Verl kompakt'}).first();
    await event.waitFor({timeout:8000});
    const eventText = (await event.innerText()).replace(/\s+/g, ' ');
    assert.match(eventText, /Testhalle Verl/);
    assert.match(eventText, /Erwachsene 12 €/);
    assert.match(eventText, /Kinder frei/);
    assert.equal(await event.getByRole('button', {name:'In Kalender eintragen'}).count(), 1, 'Kalenderexport am Termin fehlt');
    assert.ok(await overflowX(page) <= 1, 'Termine: seitlicher Überlauf');

    // Kurs: Kursstart als Kalenderdatei mit Datum und Uhrzeit des ersten Termins.
    await page.goto(base + '?bereich=family', {waitUntil:'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    await search(page,'Testkurs Verl kompakt');
    const course = page.locator('main .family-offer').filter({hasText:'Testkurs Verl kompakt'}).first();
    await course.waitFor({timeout:8000});
    await course.locator('.family-course-calendar').getByRole('button', {name:'In Kalender eintragen'}).click();
    const dialog = page.locator('dialog[open]');
    const [download] = await Promise.all([
      page.waitForEvent('download', {timeout:8000}),
      dialog.getByRole('button', {name:/Kalenderdatei/}).click(),
    ]);
    const ics = fs.readFileSync(await download.path(), 'utf8').replace(/\r\n[ \t]/g, '');
    assert.match(ics, /^SUMMARY:Testkurs Verl kompakt – Kursstart/m);
    assert.match(ics, new RegExp('^DTSTART;TZID=Europe/Berlin:' + start.replaceAll('-', '') + 'T160000', 'm'));
    await page.keyboard.press('Escape');
    assert.ok(await overflowX(page) <= 1, 'Familie: seitlicher Überlauf');

    // Ortskarte: Schließtage werden zusammengefasst, Sonderzeiten stehen mit Datum auf der Karte.
    await search(page, 'Testladen');
    await page.locator('.app-search-results button').filter({hasText:'Testladen Verl kompakt'}).first().click();
    await page.waitForTimeout(1200);
    const place = page.locator('[data-place="testladen"]');
    assert.ok(await place.locator('details.opening-entry').evaluate(d => d.open), 'Ortskarte nicht geöffnet');
    const box = (await place.locator('.opening-deviations').innerText()).replace(/\s+/g, ' ');
    assert.match(box, /Feiertage & Sonderzeiten/);
    assert.ok(box.includes(ddmm(plus(3))) && box.includes(ddmm(plus(4))), `Schließtage fehlen: ${box}`);
    assert.match(box, /Geschlossen/);
    assert.ok(box.includes(ddmm(plus(10))) && box.includes('10:00–12:00'), `Sonderzeit fehlt: ${box}`);
    assert.match((await place.innerText()).replace(/\s+/g, ' '), /Teststraße 1, 33415 Verl/);
    assert.ok(await overflowX(page) <= 1, 'Ortskarte: seitlicher Überlauf');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('Störungsnummern: mobil unter Notdienste auffindbar, anwählbar und übersetzt', async () => {
  const {context, page, errors} = await open(PROFILES[1]);
  try {
    await search(page, 'Gasgeruch');
    await page.locator('.app-search-results').getByRole('button', {name: /Gasstörung in Verl/}).click();
    assert.equal(new URL(page.url()).searchParams.get('bereich'), 'help');
    for (const [title, digits] of [
      ['Stromausfall in Verl', '08004112244'],
      ['Gasstörung in Verl', '0524650306111'],
      ['Trinkwasserstörung in Verl', '08007999970'],
    ]) {
      const card = page.locator('.help-guide article').filter({has:page.getByRole('heading', {name:title, exact:true})});
      assert.ok(await card.locator('a[href="tel:' + digits + '"]').isVisible(), title);
      assert.ok(await card.locator('a[href="https://sw-verl.de/kontakt/"]').isVisible(), title);
    }
    await page.goto(base + '?bereich=help&lang=ar', {waitUntil:'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    await page.getByRole('heading', {name:'انقطاع الكهرباء في فيرل', exact:true}).waitFor();
    assert.ok(await page.locator('.help-guide a[href="tel:08004112244"] [dir="ltr"]').isVisible());
    assert.ok(await overflowX(page) <= 1, 'kein horizontaler Überlauf');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// Notdienste und Ausflugsfinder mit angepassten Prüfdaten (relativ zu heute).
test('Notdienste: Angaben gelten 30 Tage, bestätigte Nummern zählen als frisch geprüft; Ausflugsfinder ohne feste Altersstufen', async () => {
  const profile = PROFILES[1];
  const engine = browsers[profile.engine] ? profile.engine : 'chromium';
  const {defaultBrowserType, ...device} = profile.device;
  const context = await browsers[engine].newContext({...device, locale:'de-DE', timezoneId:'Europe/Berlin', serviceWorkers:'block'});
  const daysAgo = n => new Date(Date.now() - n * 864e5).toISOString();
  let withAge = false;
  await context.route('**/family-guide.json*', async route => {
    const data = await (await route.fetch({url: base + 'family-guide.json?t=' + Date.now()})).json();
    const age = {'notruf-112': 10, 'aerztlicher-bereitschaftsdienst': 40, 'apothekennotdienst': 40};
    data.help = data.help.map(x => age[x.id] ? {...x, checkedAt: daysAgo(age[x.id])} : x);
    data.outings = data.outings.map((x, i) => ({...x, minAge: withAge && i === 0 ? 6 : null, maxAge: null}));
    return route.fulfill({status:200, contentType:'application/json', body:JSON.stringify(data)});
  });
  // Die tägliche Prüfung hat die Nummer 116117 heute auf der offiziellen Seite gefunden.
  await context.route('**/directory-links.json*', route => route.fulfill({status:200, contentType:'application/json', body:JSON.stringify({checkedAt:daysAgo(0), links:{'https://www.116117.de/de/aerztlicher-bereitschaftsdienst.php': {status:'ok', code:200, lastOkAt:daysAgo(0), phones:['116117'], phonesAt:daysAgo(0)}}})}));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  try {
    await page.goto(base + '?bereich=help', {waitUntil:'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    const card = title => page.locator('main .help-guide .local-place-card').filter({hasText: title}).first();
    await card('112').waitFor({timeout:8000});
    const note = async title => (await card(title).locator('.local-source-note').innerText()).replace(/\s+/g, ' ');
    assert.match(await note('112: Lebensbedrohlicher Notfall'), /Offizielle Angaben geprüft/);
    assert.equal(await card('112: Lebensbedrohlicher Notfall').locator('.local-source-note.warn').count(), 0, 'Vor 10 Tagen geprüfte Angabe als veraltet markiert');
    assert.match(await note('116117'), /Nummer auf der offiziellen Seite bestätigt/);
    assert.equal(await card('116117').locator('.local-source-note.warn').count(), 0, 'Heute bestätigte Nummer als veraltet markiert');
    assert.match(await note('Apothekennotdienst'), /Älterer oder eingeschränkter Stand/);

    // Ohne bestätigte Altersgrenzen gibt es keine Altersauswahl, und nie die festen Stufen „7“ und „10“.
    await page.goto(base + '?bereich=outings', {waitUntil:'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    const finder = page.locator('main .family-guide');
    await finder.waitFor({timeout:8000});
    const ageSelect = finder.locator('select:has(option:text-is("Alle Altersangaben"))');
    assert.equal(await finder.locator('select').count(), 1, 'Nur die Auswahl „Wetter und Ort“ erwartet');
    assert.equal(await ageSelect.count(), 0, 'Altersauswahl ohne bestätigte Altersgrenzen');
    assert.ok(!/7 und 10 Jahre/.test(await finder.innerText()));
    withAge = true;
    await page.reload({waitUntil:'networkidle'});
    await ageSelect.waitFor({timeout:8000});
    const options = await ageSelect.locator('option').allInnerTexts();
    assert.equal(options.length, 19, `Altersauswahl: ${options.join(', ')}`);
    assert.ok(!options.some(o => /7 und 10/.test(o)));
    assert.ok(await overflowX(page) <= 1, 'Ausflugsfinder: seitlicher Überlauf');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('Verl früher: Suche nach Stadtarchiv führt zu Stationen, Glocke-Link und ehrlichem Prüfstand (frisches Profil, iPhone SE, große Schrift, Tastatur)', async () => {
  const profile = PROFILES[1];
  const engine = browsers[profile.engine] ? profile.engine : 'chromium';
  const {defaultBrowserType, ...device} = profile.device;
  const context = await browsers[engine].newContext({...device, locale:'de-DE', timezoneId:'Europe/Berlin', serviceWorkers:'block'});
  await context.addInitScript(() => { try { localStorage.setItem('verl-large', 'true'); } catch {} });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  const GLOCKE = 'https://zeitpunkt.nrw/ulbms/periodical/titleinfo/7040749';
  try {
    await page.goto(base, {waitUntil:'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    for (const term of ['Stadtarchiv', 'Stadtgeschichte', 'Verl früher', 'historischer Stadtrundgang']) {
      await search(page, term);
      const top = await page.locator('.app-search-results .app-search-grid > *').first().innerText();
      assert.match(top, /Stadtgeschichte & Archiv/, `${term}: erster Treffer`);
    }
    // Tastatur: Treffer fokussieren und mit Enter öffnen; der Bereich öffnet ohne alten Suchbegriff.
    await search(page, 'Stadtarchiv');
    await page.locator('.app-search-results button').filter({hasText: 'Stadtgeschichte & Archiv'}).first().focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(800);
    assert.match(page.url(), /bereich=history/);
    assert.equal(await page.locator('#global-search-input').count(), 0, 'Unterseite zeigt die Suche erst über die Lupe');
    // Vorlese-Struktur: benannter Bereich mit Liste von drei Stationen (Jahr, Ort, eigener Satz).
    const stations = page.getByRole('region', {name: 'Stationen der Stadtgeschichte'});
    await stations.waitFor({timeout:8000});
    const items = stations.getByRole('listitem');
    assert.equal(await items.count(), 3);
    for (let i = 0; i < 3; i++) assert.match((await items.nth(i).innerText()).replace(/\s+/g, ' '), /\d{4}.+\S.+\./);
    assert.equal(await stations.getByRole('link', {name: 'Stadtchronik der Stadt Verl'}).getAttribute('href'), 'https://www.verl.de/stadt-zukunft/stadtportraet/stadtgeschichte.html');
    // Historische Zeitungen: direkt zur digitalisierten Glocke, als regionale Quelle gekennzeichnet.
    const glockeCard = page.locator('.history-source-entry').filter({hasText:'Historische Zeitung: Die Glocke'});
    const glocke = glockeCard.getByRole('link', {name:'Zur offiziellen Information'});
    assert.equal(await glocke.getAttribute('href'), GLOCKE);
    assert.match(await glockeCard.innerText(), /Regionale Quelle/);
    assert.equal(await page.locator('main a[href="https://zeitpunkt.nrw/"]').count(), 0);
    // Kein widersprüchliches „Quelle geprüft: Noch nicht bestätigt“ mehr.
    let text = await mainText(page);
    assert.doesNotMatch(text, /Noch nicht bestätigt/);
    assert.match(text, /Links (automatisch geprüft|von Hand geprüft am)/);
    assert.ok(await overflowX(page) <= 1, 'seitlicher Überlauf');
    // Mit der Tab-Taste erreichbar.
    let reached = false;
    for (let i = 0; i < 80 && !reached; i++) { await page.keyboard.press('Tab'); reached = await page.evaluate(u => document.activeElement?.getAttribute('href') === u, GLOCKE); }
    assert.ok(reached, 'Glocke-Link per Tab nicht erreichbar');
    // Tägliche Linkprüfung kennt alle Links: automatische Prüfzeit; ein seit Tagen fehlender Link wird markiert.
    const urls = await page.locator('.history-links a').evaluateAll(as => as.map(a => a.href));
    const since = new Date(Date.now() - 5 * 86400000).toISOString();
    await context.route('**/directory-links.json*', route => route.fulfill({status:200, contentType:'application/json', body:JSON.stringify({checkedAt:new Date().toISOString(), links:Object.fromEntries(urls.map(u => [u, u === GLOCKE ? {status:'gone', code:404, failingSince:since} : {status:'ok', code:200, lastOkAt:new Date().toISOString()}]))})}));
    await page.reload({waitUntil:'networkidle'});
    await page.getByRole('region', {name: 'Stationen der Stadtgeschichte'}).waitFor({timeout:8000});
    text = await mainText(page);
    assert.match(text, /Links automatisch geprüft:/);
    assert.match(await glockeCard.innerText(), /Seite derzeit nicht auffindbar/);
    assert.ok(await overflowX(page) <= 1, 'seitlicher Überlauf mit Hinweis');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('Nachrichten: gelöschte Originalmeldung wird ehrlich gekennzeichnet statt ins Leere zu verlinken (iPhone SE, große Schrift)', async () => {
  const profile = PROFILES[1];
  const engine = browsers[profile.engine] ? profile.engine : 'chromium';
  const {defaultBrowserType, ...device} = profile.device;
  const context = await browsers[engine].newContext({...device, locale:'de-DE', timezoneId:'Europe/Berlin', serviceWorkers:'block'});
  const today = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Berlin'}).format(new Date());
  const GONE = 'https://www.verl.de/aktuelles/testmeldung-verl-kompakt-geloescht.html';
  const placeholder = 'Weitere Informationen stehen beim verlinkten Anbieter.';
  const json = (route, data) => route.fulfill({status:200, contentType:'application/json', body:JSON.stringify(data)});
  await context.route('**/articles.json*', async route => {
    const data = await (await route.fetch({url: base + 'articles.json?t=' + Date.now()})).json();
    return json(route, [{id:'test-geloescht', title:'Testmeldung Verl kompakt ohne Originalseite', category:'Rathaus', source:'Stadt Verl', sourceURL:GONE, publishedAt:today, checkedAt:new Date().toISOString(), kind:'source-link', summary:placeholder, paragraphs:[placeholder]}, ...data]);
  });
  await context.route('**/directory-links.json*', route => json(route, {checkedAt:new Date().toISOString(), links:{[GONE]:{status:'gone', code:404, failingSince:new Date().toISOString()}}}));
  await context.addInitScript(() => { try { localStorage.setItem('verl-large', 'true'); } catch {} });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  try {
    await page.goto(base + '?bereich=news', {waitUntil:'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    const card = page.locator('main .news-card').filter({hasText:'Testmeldung Verl kompakt ohne Originalseite'}).first();
    await card.waitFor({timeout:8000});
    assert.match(await card.innerText(), /Die Originalmeldung ist beim Anbieter nicht mehr abrufbar\./);
    assert.doesNotMatch(await card.innerText(), /Weitere Informationen stehen beim verlinkten Anbieter/);
    assert.equal(await card.locator(`a[href="${GONE}"]`).count(), 0, 'toter Link wird nicht angeboten');
    await card.getByRole('button', {name:'Beitrag lesen'}).click();
    const note = page.locator('dialog[open] .source-box-gone');
    await note.waitFor({timeout:5000});
    assert.match(await page.locator('dialog[open] .source-credit').innerText(), /Quelle: Stadt Verl/);
    assert.match((await note.innerText()).replace(/\s+/g, ' '), /Die Seite ist beim Anbieter nicht mehr abrufbar\. Festgestellt am \d{2}\.\d{2}\.\d{4}/);
    assert.equal(await page.locator(`dialog[open] a[href="${GONE}"]`).count(), 0);
    assert.ok(await overflowX(page) <= 1, 'seitlicher Überlauf');
    await page.keyboard.press('Escape');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('Nachrichten: eigene Kurzinfo mit „Warum für Verl“ und Beleg-Link (iPhone SE, große Schrift)', async () => {
  const profile = PROFILES[1];
  const engine = browsers[profile.engine] ? profile.engine : 'chromium';
  const {defaultBrowserType, ...device} = profile.device;
  const context = await browsers[engine].newContext({...device, locale:'de-DE', timezoneId:'Europe/Berlin', serviceWorkers:'block'});
  const today = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Berlin'}).format(new Date());
  const SRC = 'https://www.verl.de/aktuelles/testmeldung-verl-kompakt-kreis.html';
  const PROOF = 'https://www.verl.de/serviceportal/testbeleg-verl-kompakt.html';
  const summary = 'Der Kreis Gütersloh ändert eine Testregel für Verl kompakt.';
  const relevance = 'Testbegründung: Auch Verler Haushalte sind von dieser Regel betroffen.';
  const json = (route, data) => route.fulfill({status:200, contentType:'application/json', body:JSON.stringify(data)});
  await context.route('**/articles.json*', async route => {
    const data = await (await route.fetch({url: base + 'articles.json?t=' + Date.now()})).json();
    return json(route, [{id:'test-relevanz', title:'Testmeldung Verl kompakt aus dem Kreis', category:'Kreis', source:'Kreis Gütersloh', sourceURL:SRC, publishedAt:today, checkedAt:new Date().toISOString(), kind:'editorial-fact', summary, paragraphs:[summary], relevance, relevanceURL:PROOF}, ...data]);
  });
  await context.addInitScript(() => { try { localStorage.setItem('verl-large', 'true'); } catch {} });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  try {
    await page.goto(base + '?bereich=news', {waitUntil:'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    const card = page.locator('main .news-card').filter({hasText:'Testmeldung Verl kompakt aus dem Kreis'}).first();
    await card.waitFor({timeout:8000});
    const text = (await card.innerText()).replace(/\s+/g, ' ');
    assert.ok(text.includes(summary), 'eigene Kurzinfo fehlt');
    assert.ok(text.includes('Warum für Verl: ' + relevance), 'Verl-Bezug fehlt auf der Karte');
    assert.ok(await overflowX(page) <= 1, 'seitlicher Überlauf in der Liste');
    await card.getByRole('button', {name:'Beitrag lesen'}).click();
    const box = page.locator('dialog[open] .news-relevance-reading');
    await box.waitFor({timeout:5000});
    assert.match((await box.innerText()).replace(/\s+/g, ' '), /Warum für Verl Testbegründung: Auch Verler Haushalte/);
    const proof = box.getByRole('link', {name:'Beleg ansehen'});
    assert.equal(await proof.getAttribute('href'), PROOF);
    const h = (await proof.boundingBox()).height;
    assert.ok(h >= 44, 'Beleg-Link zu klein: ' + h);
    assert.equal(await page.locator(`dialog[open] .source-box a.original-link[href="${SRC}"]`).count(), 1, 'Originalquelle fehlt');
    assert.ok(await overflowX(page) <= 1, 'seitlicher Überlauf im Beitrag');
    await page.keyboard.press('Escape');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('Offline-Modus: Service Worker aktiv, zuletzt geladene App startet ohne Netz', async () => {
  const {context, page} = await open(PROFILES[2]);
  try {
    await page.waitForFunction(async () => !!(await navigator.serviceWorker?.getRegistration())?.active, null, {timeout: 10000});
    await page.reload({waitUntil:'networkidle'});
    await context.setOffline(true);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('nav:visible').first().waitFor({timeout: 8000});
    assert.ok((await mainText(page)).length > 80, 'App startet offline nicht');
  } finally { await context.close(); }
});

test('Familie: keine feste Altersvorgabe, Auswahl bleibt nur lokal gespeichert, alte Auswahl bleibt erhalten', async () => {
  const {context, page, errors} = await open(PROFILES[1], base + '?bereich=family');
  try {
    const main = page.locator('main');
    await main.getByRole('heading', {name: 'Angebote für Kinder und Jugendliche'}).waitFor({timeout: 8000});
    const text = await mainText(page);
    assert.ok(!/7 oder 10 Jahre|Kinder ab 7 Jahren/.test(text), 'Feste Vorauswahl 7/10 ist noch sichtbar');
    assert.ok(text.includes('Alle Kinderangebote'), 'Ohne Auswahl fehlen „Alle Kinderangebote“');
    const count = async () => Number((await main.locator('.section-heading .muted').first().innerText()).match(/\d+/)?.[0] || 0);
    const all = await count();
    assert.ok(all > 0, 'Keine Angebote ohne Altersauswahl');
    await main.getByLabel('Alter hinzufügen').selectOption('12');
    await main.getByRole('button', {name: 'Alter entfernen'}).first().waitFor();
    const filtered = await count();
    assert.ok(filtered > 0 && filtered < all, `Altersfilter wirkt nicht (${filtered} von ${all})`);
    assert.equal(await page.evaluate(() => localStorage.getItem('verl-family-profile')), '{"ages":[12]}');
    await page.reload({waitUntil: 'networkidle'});
    await main.getByRole('button', {name: 'Alter entfernen'}).first().waitFor({timeout: 8000});
    assert.equal(await count(), filtered, 'Auswahl nach Neuladen nicht erhalten');
    await main.getByRole('button', {name: 'Alle Altersgruppen zeigen'}).click();
    assert.equal(await count(), all);
    // A choice saved by the previous version ({age1, age2}) is taken over.
    await page.evaluate(() => localStorage.setItem('verl-family-profile', JSON.stringify({age1: 8, age2: 13})));
    await page.reload({waitUntil: 'networkidle'});
    await main.getByRole('button', {name: 'Für alle Kinder gemeinsam'}).waitFor({timeout: 8000});
    const chips = await main.locator('.family-age-chip').allInnerTexts();
    assert.deepEqual(chips.map(s => s.trim()), ['8 Jahre', '13 Jahre']);
    assert.ok(await overflowX(page) <= 1, 'Horizontaler Überlauf im Familienbereich');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('Startseite kompakt: Hinweis, acht Schnellzugriffe, „Heute in Verl“ vor den Meldungen; Verkehr unter Service', async () => {
  const {context, page, errors} = await open(PROFILES[0]);
  try {
    const main = page.locator('main');
    const credit = await main.locator('.home-project-credit').innerText();
    assert.ok(credit.includes('Johann Klass') && credit.includes('Kein offizielles Angebot der Stadt Verl.'), 'Hinweis auf Betreiber und Unabhängigkeit fehlt');
    const tiles = await main.locator('.home-direct button').allInnerTexts();
    assert.equal(tiles.length, 8, 'Es sollen acht Schnellzugriffe sein');
    const top = async selector => main.locator(selector).first().evaluate(el => el.getBoundingClientRect().top + window.scrollY);
    assert.ok(await top('.today-overview') < await top('.home-local-news'), '„Heute in Verl“ steht nicht vor „Aktuell in Verl“');
    assert.ok(await top('.today-overview') < page.viewportSize().height, '„Heute in Verl“ beginnt nicht auf dem ersten Bildschirm');
    assert.equal(await page.locator('.bottom-banner').count(), 1, 'Hinweis „Als App speichern“ fehlt auf der Startseite');
    // "Termine heute" opens the events with the period "Heute".
    await main.locator('.home-direct button', {hasText: 'Termine'}).click();
    await page.getByRole('button', {name: 'Heute', exact: true}).waitFor({timeout: 8000});
    assert.equal(await page.getByRole('button', {name: 'Heute', exact: true}).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('.bottom-banner').count(), 0, 'Werbeblock soll nicht auf jeder Seite stehen');
    // Bus & Verkehr now lives under Service.
    await page.goto(base + '?bereich=mobility', {waitUntil: 'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    assert.equal(await navButton(page, 'Service').getAttribute('aria-current'), 'page', 'Bus & Verkehr gehört zu Service');
    await go(page, 'Service');
    assert.ok(await page.locator('.sub-nav').getByRole('button',{name:/^Bus( & Verkehr)?$/}).isVisible(), 'Service-Menü verlinkt Bus & Verkehr nicht');
    await go(page, 'Mehr');
    const more = await main.locator('.more-list').innerText();
    assert.ok(more.includes('Verl von A bis Z') && !more.includes('Bus & Verkehr'), 'Mehr-Übersicht nicht aktualisiert');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('Startseite iPhone SE (3. Gen., Safari-Ansicht): „Heute in Verl“ auf dem ersten Bildschirm, je zwei Termine und Meldungen, Warnung bleibt sichtbar', async () => {
  // 375 × 548: sichtbare Fläche des iPhone SE (3. Gen.) in Safari mit Adress- und Symbolleiste.
  const engine = browsers.webkit ? 'webkit' : 'chromium';
  const {defaultBrowserType, ...device} = devices['iPhone SE (3rd gen)'];
  const now = Date.now(), iso = t => new Date(t).toISOString();
  for (const [large, warn] of [[false, false], [true, false], [false, true]]) {
    const context = await browsers[engine].newContext({...device, viewport:{width:375, height:548}, locale:'de-DE', timezoneId:'Europe/Berlin', serviceWorkers:'block'});
    if (large) await context.addInitScript(() => { try { localStorage.setItem('verl-large', 'true'); } catch {} });
    await context.route('**/weather.json*', route => route.fulfill({contentType:'application/json', body:JSON.stringify({temperature:1, code:3, observedAt:iso(now - 900000), warnings:{status:'ok', checkedAt:iso(now - 600000), page:'https://www.dwd.de/DE/wetter/warnungen_gemeinden/warnWetter_node.html?ort=Verl', items:warn?[{id:'test-glatt', event:'GLÄTTE', severity:'Minor', level:1, headline:'Amtliche WARNUNG vor GLÄTTE', onset:iso(now - 3600000), expires:iso(now + 5 * 3600000)}]:[]}})}));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    const label = `${large ? 'große Schrift' : 'normale Schrift'}${warn ? ', mit Warnung' : ''}`;
    try {
      await page.goto(base, {waitUntil:'networkidle'});
      await page.locator('main[aria-busy="false"]').waitFor();
      const fold = (await page.locator('nav.mobile-main-nav').boundingBox()).y;
      const bottom = async locator => { const b = await locator.boundingBox(); return b.y + b.height; };
      assert.ok(await bottom(page.locator('#global-search-input')) <= fold, 'Suche nicht ohne Scrollen sichtbar: ' + label);
      const tiles = page.locator('.home-direct button');
      assert.equal(await tiles.count(), 8);
      for (let i = 0; i < 8; i++) {
        const box = await tiles.nth(i).boundingBox();
        assert.ok(box.height >= 44 && box.y + box.height <= fold, `Schnellzugriff ${i + 1} nicht ohne Scrollen sichtbar (${label})`);
      }
      const heading = page.getByRole('heading', {name:'Heute in Verl', level:2});
      if (warn) {
        const summary = page.locator('.local-warning summary');
        assert.ok(await bottom(summary) <= fold, 'Aktive Warnung nicht auf dem ersten Bildschirm');
        assert.ok((await summary.boundingBox()).y < (await heading.boundingBox()).y, 'Warnung steht nicht vor „Heute in Verl“');
      } else {
        assert.ok(await bottom(heading) <= fold, '„Heute in Verl“ nicht auf dem ersten Bildschirm: ' + label);
        assert.equal(await page.locator('.today-overview .local-now').count(), 1, 'Wetterzeile gehört unter „Heute in Verl“');
        assert.match((await page.locator('.today-overview .local-now').innerText()).replace(/\s+/g, ' '), /\d{2}:\d{2}/);
      }
      assert.ok(await page.locator('.local-now').getByText('Uhrzeit in Verl').count() === 1, 'Beschriftung für Screenreader fehlt');
      // Zwei Termine mit 44-px-Merkknopf und klarer Weg zur Liste.
      const events = page.locator('.today-overview .overview-event');
      assert.ok(await events.count() <= 2, 'mehr als zwei Termine auf der Startseite');
      for (let i = 0; i < await events.count(); i++) {
        const save = events.nth(i).getByRole('button', {name:/In der App (merken|gemerkt)/});
        const box = await save.boundingBox();
        assert.ok(box.width >= 44 && box.height >= 44, 'Merkknopf zu klein');
      }
      assert.ok((await page.getByRole('button', {name:'Alle Termine'}).boundingBox()).height >= 44);
      // Zwei aktuelle Meldungen, dann „Alle Meldungen“.
      assert.ok(await page.locator('.home-local-headlines > *').count() <= 2, 'mehr als zwei Meldungen auf der Startseite');
      const all = page.locator('.home-local-news').getByRole('button', {name:'Alle Meldungen'});
      assert.ok((await all.boundingBox()).height >= 44);
      assert.ok(await overflowX(page) <= 1, 'seitlicher Überlauf: ' + label);
      if (!large && !warn) {
        await all.click();
        await page.waitForURL(url => url.searchParams.get('bereich') === 'news');
      }
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
});

test('Bus: Zeitstand und Unterschied Echtzeit/Fahrplan bleiben klar, älterer Stand zeigt nur Fahrplan (iPhone SE, große Schrift)', async () => {
  const profile = PROFILES[1];
  const engine = browsers[profile.engine] ? profile.engine : 'chromium';
  const {defaultBrowserType, ...device} = profile.device;
  const iso = t => new Date(t).toISOString();
  const fixture = (checked) => ({attemptedAt: iso(checked), source:'moBiel / VRR Haltestellenmonitor', stations:[{stationId:23006753, stationName:'Verl, Bahnhof', status:'ok', checkedAt:iso(checked), sourceTime:iso(checked), sourceURL:'https://haltestellenmonitor.vrr.de/vu/mobiel?station=23006753#/index', rows:[
    {id:'t1', line:'S18', direction:'Bielefeld, Europa Platz/Hbf', departureAt:iso(Date.now() + 9 * 60000), scheduledAt:iso(Date.now() + 9 * 60000), hasRealtime:false, delayMinutes:null, platform:'', supplement:''},
    {id:'t2', line:'85', direction:'Schloß Holte, Bahnhof', departureAt:iso(Date.now() + 23 * 60000), scheduledAt:iso(Date.now() + 20 * 60000), hasRealtime:true, delayMinutes:3, platform:'', supplement:''}]}]});
  for (const [label, checked] of [['frisch', Date.now() - 2 * 60000], ['älter', Date.now() - 40 * 60000]]) {
    const context = await browsers[engine].newContext({...device, locale:'de-DE', timezoneId:'Europe/Berlin', serviceWorkers:'block'});
    await context.addInitScript(() => { try { localStorage.setItem('verl-large', 'true'); } catch {} });
    await context.route('**/departures.json*', route => route.fulfill({contentType:'application/json', body:JSON.stringify(fixture(checked))}));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    try {
      await page.goto(base + '?bereich=mobility', {waitUntil:'networkidle'});
      await page.locator('main[aria-busy="false"]').waitFor();
      const board = page.locator('.departure-board');
      const stamp = board.locator('.departure-stamp');
      await stamp.waitFor({timeout:8000});
      assert.match((await stamp.innerText()).replace(/\s+/g, ' '), /Stand der Abfahrten: \d{2}\.\d{2}\., \d{2}:\d{2}/);
      const rows = board.locator('.departure-row');
      assert.equal(await rows.count(), 2, 'zwei bevorstehende Fahrten: ' + label);
      const second = (await rows.nth(1).innerText()).replace(/\s+/g, ' ');
      if (label === 'frisch') {
        assert.match(await board.locator('.departure-legend').innerText(), /Echtzeit[\s\S]*Fahrplan/);
        assert.match((await rows.nth(0).innerText()).replace(/\s+/g, ' '), /Fahrplan/);
        assert.match(second, /Echtzeit Plan \d{2}:\d{2}/, 'Echtzeitfahrt zeigt Planzeit nicht');
      } else {
        assert.match(await board.locator('.departure-old-note').innerText(), /älter als zehn Minuten[\s\S]*nur Fahrplanzeiten/);
        assert.equal(await board.locator('.departure-row .departure-tag-realtime').count(), 0, 'alte Prognose als Echtzeit gezeigt');
        assert.match(second, /Fahrplan/);
        assert.doesNotMatch(second, /Plan \d/);
      }
      assert.ok(await overflowX(page) <= 1, 'seitlicher Überlauf: ' + label);
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
});

test('Handystart: Suche und vier Alltagsziele stehen vor dem Wetter und führen ans Ziel', async () => {
  for (const profile of [PROFILES[0], PROFILES[1], PROFILES[2]]) {
    const {context, page, errors} = await open(profile, base, {serviceWorkers:'block'});
    try {
      // The separate DWD test covers the first screen with an active warning.
      await context.route('**/weather.json*', route => route.fulfill({contentType:'application/json',body:JSON.stringify({
        warnings:{status:'ok',checkedAt:new Date().toISOString(),items:[]}
      })}));
      await page.goto(base,{waitUntil:'networkidle'});
      await page.locator('main[aria-busy="false"]').waitFor();
      const tiles = page.locator('.home-direct button');
      const search = await page.locator('#global-search-input').boundingBox();
      const weather = await page.locator('.local-now').boundingBox();
      assert.equal(await tiles.count(), 8);
      for (const [i, label, route] of [[0,'Abfall','waste'], [1,'Bus','mobility'], [2,'Termine heute','events'], [3,'Öffnungszeiten','openings']]) {
        const tile = tiles.nth(i);
        assert.equal((await tile.innerText()).replaceAll('\u00ad','').trim(), label);
        const box = await tile.boundingBox();
        assert.ok(search.y + search.height <= box.y, 'Suchfeld steht nicht vor den Schnellzugriffen');
        assert.ok(box.y + box.height <= weather.y, 'Alltagsziel steht nicht vor dem Wetter');
        assert.ok(box.height >= 44 && box.y + box.height <= page.viewportSize().height, 'Alltagsziel ist nicht ohne Scrollen bequem erreichbar');
        await tile.click();
        await page.waitForURL(url => url.searchParams.get('bereich') === route);
        await page.goto(base, {waitUntil:'networkidle'});
        await page.locator('main[aria-busy="false"]').waitFor();
      }
      assert.ok(await overflowX(page) <= 1);
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
});

test('Wetterkasten zeigt amtliche DWD-Warnungen für Verl und kennzeichnet einen unbestätigten Stand', async () => {
  const profile = PROFILES[1];
  const engine = browsers[profile.engine] ? profile.engine : 'chromium';
  const {defaultBrowserType, ...device} = profile.device;
  // Playwright cannot intercept requests that pass a service worker (WebKit), so the worker is blocked here.
  const context = await browsers[engine].newContext({...device, locale: 'de-DE', timezoneId: 'Europe/Berlin', serviceWorkers: 'block'});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  const now = Date.now(), iso = t => new Date(t).toISOString();
  let warnings = {status: 'ok', checkedAt: iso(now - 600000), page: 'https://www.dwd.de/DE/wetter/warnungen_gemeinden/warnWetter_node.html?ort=Verl', items: [{id: 'test-1', event: 'STURMBÖEN', severity: 'Moderate', level: 2, headline: 'Amtliche WARNUNG vor STURMBÖEN', description: 'Es treten Sturmböen mit Geschwindigkeiten um 70 km/h auf.', instruction: 'Hinweis auf: herabstürzende Äste.', onset: iso(now - 3600000), expires: iso(now + 5 * 3600000)}]};
  await page.route('**/weather.json*', route => route.fulfill({contentType: 'application/json', body: JSON.stringify({temperature: 5, code: 3, observedAt: iso(now - 900000), warnings})}));
  try {
    await page.goto(base, {waitUntil: 'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    const warning = page.locator('.local-warning.level-2');
    await warning.waitFor({timeout: 8000});
    assert.match(await warning.innerText(), /Warnung vor markantem Wetter \(Stufe 2\)[\s\S]*Amtliche WARNUNG vor STURMBÖEN/);
    await warning.locator('summary').click();
    assert.ok(await warning.getByText('Warnungen für Verl beim DWD').isVisible(), 'Link zum DWD fehlt');
    assert.ok(await overflowX(page) <= 1, 'Überlauf mit Warnung');
    // A failed check must not read as "no warning".
    warnings = {...warnings, status: 'error', items: []};
    await page.reload({waitUntil: 'networkidle'});
    await page.locator('.local-weather-details > summary').click();
    await page.getByText('Warnstatus des DWD derzeit nicht bestätigt').waitFor({timeout: 8000});
    assert.equal(await page.getByText('Keine amtliche Wetterwarnung für Verl').count(), 0);
    warnings = {...warnings, status: 'ok', items: []};
    await page.reload({waitUntil: 'networkidle'});
    await page.locator('.local-weather-details > summary').click();
    await page.getByText('Keine amtliche Wetterwarnung für Verl').waitFor({timeout: 8000});
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('Restaurants: neue Lokale über die Suche auffindbar, Karte mit Speisekarte und Wochenplan ohne Überlauf', async () => {
  const {context, page, errors} = await open(PROFILES[1]);
  try {
    for (const [term, name] of [['koetterhaus', 'Kötterhaus Café'], ['lecoq', 'Bistro Le Coq'], ['Bürmanns Hof', 'Bürmann’s Hof'], ['Henkenjohann', 'Haus Henkenjohann']]) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await search(page, term);
      // „Haus Henkenjohann · Feiern“ (Räume mieten) is a separate entry of the same house.
      await page.locator('.app-search-results button').filter({hasText: name}).filter({hasNotText: 'Feiern'}).first().click();
      await page.waitForTimeout(1200);
      const card = page.locator('[data-place]').filter({hasText: name}).filter({hasNotText: 'Säle mieten'}).first();
      assert.ok(await card.locator('details.opening-entry').evaluate(d => d.open), `${name}: Karte nicht geöffnet`);
      const text = await card.innerText();
      assert.match(text, /Speisekarte/, `${name}: Speisekarte fehlt`);
      assert.ok(await overflowX(page) <= 1, `${name}: seitlicher Überlauf`);
    }
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('Mobil: große Aа-Schrift greift bei Suche, Nachrichten und Wetterquellen', async () => {
  const pro = {engine:'webkit', device:{...PROFILES[0].device, viewport:{width:402,height:745}}};
  const {context,page} = await open(pro);
  try {
    const selectors = ['#global-search-input','.home-local-headlines strong','.local-now-source a'];
    const sizes = () => Promise.all(selectors.map(s => page.locator(s).first().evaluate(e => parseFloat(getComputedStyle(e).fontSize))));
    const normal = await sizes();
    const aa = page.getByRole('button',{name:'Schriftgröße ändern'});
    await aa.click();
    assert.equal(await aa.getAttribute('aria-pressed'),'true');
    const large = await sizes();
    for (const [i,s] of selectors.entries()) assert.ok(large[i]>normal[i], `${s}: ${normal[i]} -> ${large[i]}`);
    assert.ok(await overflowX(page)<=1);
  } finally { await context.close(); }
});

test('Russisch mobil: Hinweis im Dialog und Navigationswörter auf einer Zeile', async () => {
  const compact = {engine:'webkit',device:{...PROFILES[1].device,viewport:{width:320,height:640}}};
  const {context,page} = await open(compact);
  try {
    await page.getByRole('button',{name:'Schriftgröße ändern'}).click();
    await openLanguages(page);await page.getByRole('button',{name:'Русский',exact:true}).click();
    await navButton(page,'События').waitFor();
    assert.equal(await page.locator('.translation-notice').isVisible(),false);
    assert.ok(await overflowX(page)<=1);
    const labels = await page.locator('.mobile-main-nav .nav-item > span').evaluateAll(elements => elements.map(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return [el.textContent,range.getClientRects().length,range.getBoundingClientRect().width,el.parentElement.getBoundingClientRect().width];
    }));
    for (const [label,lines,width,buttonWidth] of labels) {
      assert.equal(lines,1,label);
      assert.ok(width<=buttonWidth+1,label);
    }
    await openLanguages(page);await page.getByRole('button',{name:'Об этом переводе'}).click();
    const dialog = page.getByRole('dialog',{name:'Русский перевод'});
    await dialog.waitFor();
    assert.ok(await dialog.getByText('Новые данные переводятся автоматически', {exact:false}).first().isVisible());
    await dialog.getByRole('button',{name:'Немецкий оригинал'}).click();
    await navButton(page,'Termine').waitFor();
  } finally { await context.close(); }
});

test('Startseite: Abfall-Link führt ohne freigeschaltete Straßendaten zur Stadt', async () => {
  const {context,page} = await openWaste(PROFILES[1], {available:false});
  try {
    await page.goto(base,{waitUntil:'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    const overview = page.locator('.overview-waste-actions');
    const link = overview.getByRole('link',{name:'Abfallkalender der Stadt'});
    await link.waitFor();
    assert.match(await link.getAttribute('href'),/^https:\/\/www\.verl\.de\/.*umwelt-und-abfallkalender\.html$/);
    assert.equal(await overview.getByRole('button',{name:'Straße wählen'}).count(),0);
    await page.locator('.home-direct').getByRole('button',{name:'Abfall',exact:true}).click();
    await page.getByText('Abfuhrtermine noch nicht in der App',{exact:true}).waitFor();
    assert.equal(await page.locator('#waste-street-input').count(),0);
  } finally { await context.close(); }
});

test('Regionale Ausflugsziele: acht Original-Links, Freifilter, App-Suche und arabische Karten auf kleinem Handy', async () => {
  const {context, page, errors} = await open(PROFILES[1]);
  try {
    await go(page, 'Familie');
    await page.locator('main .home-utility').getByRole('button', {name:'Familienausflüge'}).click();
    const finder = page.locator('main .family-guide');
    const regional = finder.locator('.outing-group').filter({has:page.getByRole('heading', {name:'Ausflugsziele rund um Verl', exact:true})});
    await finder.locator('button[aria-controls="outing-list"]').click();
    await regional.waitFor();
    assert.equal(await regional.locator('.outing-card').count(), 8);
    assert.equal(await regional.locator('.outing-card a[href^="https://"]').count(), 8);
    assert.equal(await finder.locator('[data-outing="wassererlebnisweg-oelbach"]').count(), 1);
    assert.ok(await overflowX(page) <= 1, 'Ausflugsfinder: seitlicher Überlauf');
    await finder.getByRole('checkbox', {name:'Nur ausdrücklich kostenlose Angebote'}).check();
    const moreFree=finder.locator('button[aria-controls="outing-list"]');if(await moreFree.isVisible())await moreFree.click();
    await regional.locator('[data-outing="ausflug-tierpark-olderdissen"]').waitFor();
    assert.equal(await regional.locator('.outing-card').count(), 3);
    await finder.getByRole('checkbox', {name:'Nur ausdrücklich kostenlose Angebote'}).uncheck();

    await search(page, 'Wiedenbrücker Schule');
    await page.locator('.app-search-results button').filter({hasText:'Museum Wiedenbrücker Schule'}).first().click();
    const museum = finder.locator('[data-outing="ausflug-museum-wiedenbruecker-schule"]');
    await museum.waitFor();
    assert.equal(await museum.locator('a').getAttribute('href'), 'https://wiedenbruecker-schule.de/museum/');

    await page.goto(base + '?bereich=outings&lang=ar', {waitUntil:'networkidle'});
    await page.locator('main[aria-busy="false"]').waitFor();
    await finder.locator('button[aria-controls="outing-list"]').click();
    await finder.getByRole('heading', {name:'وجهات للزيارة بالقرب من فيرل', exact:true}).waitFor();
    await museum.getByText('يعرض المتحف في ورشة سابقة الحرف الفنية ويروي تاريخ فيدنبروك.', {exact:true}).waitFor();
    assert.ok(await overflowX(page) <= 1, 'Arabischer Ausflugsfinder: seitlicher Überlauf');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});
