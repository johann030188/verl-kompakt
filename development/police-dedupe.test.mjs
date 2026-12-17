import test from 'node:test';
import assert from 'node:assert/strict';
import {createPoliceSource,mergeOfficialPoliceNotices} from '../police-source.mjs';
const description='Gütersloh (ots) - Verl (FK) - Bislang unbekannte Täter waren am vergangenen Wochenende an einer Firma an der Beispielstraße. Die Polizei bittet um sachdienliche Hinweise aus der Bevölkerung. Weitere Einzelheiten wurden am folgenden Werktag mitgeteilt. Die Meldung wird elektronisch verteilt.';
const rss=(array)=>'<rss><title>Presseportal.de - Polizei Gütersloh</title>'+array.map(([id,text,time])=>`<item><title>Einbruch an der Beispielstraße</title><link>https://www.presseportal.de/blaulicht/pm/23127/${id}</link><pubDate>Mon, 23 Nov 2026 ${time||'16:20:00'} GMT</pubDate><description><![CDATA[${text}]]></description></item>`).join('')+'</rss>';
const parse=createPoliceSource({dom:s=>s,txt:s=>s,decode:s=>s}).parseRSS;
test('evidence from official original bodies distinguishes duplicates from same-title independent reports',()=>{
 const distinct=description.replace('am vergangenen Wochenende','in der Nacht zum Freitag');
 const merged=mergeOfficialPoliceNotices(parse(rss([[1,description],[2,description],[3,distinct],[3,distinct]])));
 assert.deepEqual(merged.map(x=>x.id),['police-3','police-2']);
 assert.deepEqual(merged.map(x=>x.title),['Einbruch in Verl','Einbruch in Verl']);
 assert.ok(merged.every(x=>Object.getOwnPropertySymbols(x).length===0));
 assert.ok(!JSON.stringify(merged).includes('Beispielstraße'));
});
