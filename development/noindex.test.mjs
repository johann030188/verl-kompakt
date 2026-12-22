import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Wunsch des Betreibers (22.12.2026): Suchmaschinen sollen die Seite nicht auflisten.
test('Seite bittet Suchmaschinen, sie nicht aufzulisten',()=>{
 for(const name of ['index.html','../index.html'])
  assert.match(fs.readFileSync(new URL(name,import.meta.url),'utf8'),/<head>[\s\S]*<meta name="robots" content="noindex">[\s\S]*<\/head>/,name);
});
