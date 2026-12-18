import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {checkLink,landsOnStartPage,nextLinkState} from '../directory-links-source.mjs';
import {articleLinkIssue} from './opening-directory.mjs';

const read=name=>JSON.parse(fs.readFileSync(new URL('../'+name+'.json',import.meta.url)));

test('Linkprüfung: Umleitung einer Unterseite auf die Startseite gilt als nicht mehr vorhanden',async()=>{
 assert.equal(landsOnStartPage('https://example.org/aktuelles/meldung.html','https://example.org/'),true);
 assert.equal(landsOnStartPage('https://example.org/aktuelles/meldung.html','https://example.org/index.php'),true);
 assert.equal(landsOnStartPage('https://example.org/','https://example.org/'),false,'Startseite selbst ist kein Fehler');
 assert.equal(landsOnStartPage('https://example.org/a','https://example.org/de/a'),false);
 assert.equal(landsOnStartPage('https://example.org/a','https://example.org/?page=2'),false);
 const moved=async()=>({status:200,url:'https://example.org/'});
 assert.deepEqual(await checkLink('https://example.org/aktuelles/alt.html',moved),{status:'gone',code:200,landing:true});
 const same=async()=>({status:200,url:'https://example.org/aktuelles/neu.html'});
 assert.deepEqual(await checkLink('https://example.org/aktuelles/neu.html',same),{status:'ok',code:200});
 const state=nextLinkState({},{'https://example.org/aktuelles/alt.html':{status:'gone',code:200,landing:true}},new Date('2026-12-18T10:00:00Z'));
 assert.equal(state.links['https://example.org/aktuelles/alt.html'].landing,true);
});

test('Nachrichten: gelöschte Originalmeldung sofort, Serverfehler erst nach drei Tagen, Bot-Sperre nie als Fehler',()=>{
 const now=new Date('2026-12-18T12:00:00Z'),url='https://www.verl.de/aktuelles/alt.html';
 const at=(row)=>({checkedAt:'2026-12-18T10:00:00Z',links:{[url]:row}});
 assert.deepEqual(articleLinkIssue(at({status:'gone',code:404,failingSince:'2026-12-18T10:00:00.000Z'}),url,now),{status:'gone',since:'2026-12-18',landing:false});
 assert.deepEqual(articleLinkIssue(at({status:'gone',code:200,landing:true,failingSince:'2026-12-18T10:00:00.000Z'}),url,now),{status:'gone',since:'2026-12-18',landing:true});
 assert.equal(articleLinkIssue(at({status:'error',failingSince:'2026-12-17T10:00:00.000Z'}),url,now),null);
 assert.deepEqual(articleLinkIssue(at({status:'error',failingSince:'2026-12-10T10:00:00.000Z'}),url,now),{status:'error',since:'2026-12-10'});
 assert.equal(articleLinkIssue(at({status:'blocked',code:403}),url,now),null);
 assert.equal(articleLinkIssue(at({status:'ok',code:200}),url,now),null);
 assert.equal(articleLinkIssue(null,url,now),null);
});

test('Archiv: FC Kaunitz in Herford verweist auf den datierten DFB-Spielbericht statt auf eine wechselnde Ergebnisseite',()=>{
 const a=read('articles').find(x=>x.id==='fc-kaunitz-sc-herford-1-1-20261129');
 assert.equal(a.sourceURL,'https://www.fussball.de/mgc.newsdetail/-/article-uuid/032RR3Q7H4000000VS5489C0VVRITTP7');
 assert.equal(a.source,'FUSSBALL.DE');
 // Keine allgemeinen Ergebnis- oder Übersichtsseiten mehr als Beleg für ein einzelnes Spiel.
 assert.ok(read('articles').every(x=>!/radioherford\.de\/sport\/fussballergebnisse/.test(x.sourceURL)));
});
