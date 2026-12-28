import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import react from '@vitejs/plugin-react';
const source=path.dirname(fileURLToPath(import.meta.url)),root=path.dirname(source),temp=path.join(source,'.build'),out=path.join(temp,'dist');
// Default to the existing GitHub Pages path; the standalone Site lives at /.
const base=process.env.VERL_BASE||'/verl-kompakt/';
if(!base.startsWith('/')||!base.endsWith('/'))throw new Error('VERL_BASE must start and end with /');
const overlays=['verl-start-dez14.css','safari-anmerkungen-v1.css','safari-anmerkungen-v1.js'];
fs.mkdirSync(temp,{recursive:true});
for(const name of ['Dashboard.tsx','SourceReference.tsx','source-reference.css','ThumbBar.tsx','Rathaus.tsx','rathaus.mjs','rathaus.css','Playgrounds.tsx','playgrounds.mjs','ListPaging.tsx','useHeadingScale.ts','IdCardGuide.tsx','PassportGuide.tsx','passport-guide.mjs','passport-source.mjs','id-card.mjs','id-card.css','HistoryGuide.tsx','history-guide.mjs','history-guide.json','history-guide.css','LocalWeather.tsx','clear-navigation.css','compact-header.css','discovery.mjs','discovery-ru.json','TodayOverview.tsx','HomeSoon.tsx','home-soon.mjs','home-soon.css','weather-warnings.mjs','LocalPhotos.tsx','local-photos.css','changes-utils.mjs','app-search.mjs','suggestions.mjs','search-utils.mjs','search-intents.mjs','EventTools.tsx','WasteFinder.tsx','waste-directory.mjs','private-waste.mjs','LocalWasteCalendar.tsx','waste-local.mjs','event-tools.mjs','LocalPlaces.tsx','local-places.css','daily-guide.css','OpeningHours.tsx','opening-directory.mjs','directory-extras.json','directory-contacts.json','EventHighlights.tsx','EventStream.tsx','NewsFreshness.tsx','news-feed.mjs','news-freshness.css','EventBrowser.tsx','event-catalog.mjs','event-browser.css','event-feed.mjs','event-stream.css','Market.tsx','local-guide-utils.mjs','local-guide.css','Pools.tsx','pool-state.mjs','CitySearch.tsx','city-search.mjs','VerlABC.tsx','verl-abc.css','Favorites.tsx','Family.tsx','family-utils.mjs','Mobility.tsx','departures.mjs','Police.tsx','expansion.css','LanguageTools.tsx','language.mjs','language.css','ui-ru.json','ui-en.json','ui-tr.json','ui-ar.json','main.tsx','style.css','index.html']){
 let content=fs.readFileSync(path.join((/^ui-[a-z]{2}\.json$/.test(name)||name==='passport-source.mjs')?root:source,name),'utf8');
 if(name==='Dashboard.tsx')content=content.replaceAll("BASE+'data/'","BASE");
 fs.writeFileSync(path.join(temp,name),content);
}
fs.copyFileSync(path.join(source,'city-search.mjs'),path.join(root,'city-search.mjs'));
const read=name=>JSON.parse(fs.readFileSync(path.join(root,name+'.json'),'utf8'));
const initial={...read('live'),weather:fs.existsSync(path.join(root,'weather.json'))?read('weather'):null,directoryLinks:fs.existsSync(path.join(root,'directory-links.json'))?read('directory-links'):null,departures:read('departures'),articles:read('articles'),openingHours:read('opening-hours'),restaurants:read('restaurants'),familyGuide:read('family-guide'),verlAbc:read('verl-abc'),eventPrices:read('event-prices'),eventTips:read('event-tips'),lastDigestAt:read('digest').checkedAt};
fs.writeFileSync(path.join(temp,'initial.json'),JSON.stringify(initial));
await build({configFile:false,root:temp,publicDir:false,base,plugins:[react()],build:{outDir:out,emptyOutDir:true}});
for(const name of fs.readdirSync(path.join(out,'assets')))fs.copyFileSync(path.join(out,'assets',name),path.join(root,name));
for(const name of overlays)fs.copyFileSync(path.join(source,name),path.join(root,name));
const overlayTags=overlays.map(name=>name.endsWith('.css')?`<link rel="stylesheet" href="${base}${name}">`:`<script defer src="${base}${name}"></script>`).join('\n  ');
const html=fs.readFileSync(path.join(out,'index.html'),'utf8').replaceAll(base+'assets/',base).replace('</head>', '  '+overlayTags+'\n</head>');
fs.writeFileSync(path.join(root,'index.html'),html);
console.log('Web-App im Repository aktualisiert; bestehende Inhalte und PWA-Adresse erhalten.');



