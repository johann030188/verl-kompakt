import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {searchApp} from './app-search.mjs';
import {directoryLinkURLs} from '../directory-links-source.mjs';

const read = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const familyGuide = read('family-guide.json');
const utilities = [
  ['stromstoerung-verl', '08004112244', ['Stromausfall', 'elektrik kesintisi', 'Störungsnummer']],
  ['gasstoerung-verl', '0524650306111', ['Gasgeruch', 'запах газа', 'Störungsnummer']],
  ['wasserstoerung-verl', '08007999970', ['Wasserausfall', 'انقطاع المياه', 'Störungsnummer']]
];

test('Verler Störungsnummern sind einzeln belegt und in der Hilfesuche auffindbar', () => {
  for (const [id, digits, queries] of utilities) {
    const matches = familyGuide.help.filter(x => x.id === id);
    assert.equal(matches.length, 1, id);
    const [item] = matches;
    assert.equal(item.phone.replace(/\D/g, ''), digits, id);
    assert.equal(item.sourceURL, 'https://sw-verl.de/kontakt/', id);
    assert.ok(Date.parse(item.checkedAt), id);
    for (const q of queries) {
      const match = searchApp(q, {familyGuide}, '2026-12-22').slice(0, 8).find(x => x.id === id);
      assert.equal(match?.section, 'help', q);
    }
  }
  assert.ok(directoryLinkURLs(familyGuide.help).includes('https://sw-verl.de/kontakt/'));
});

test('alle neuen sichtbaren Hilfetexte sind in RU, EN, TR und AR hinterlegt', () => {
  const keys = new Set(utilities.flatMap(([id]) => {
    const {title, description, caution} = familyGuide.help.find(x => x.id === id);
    return [title, description, caution].filter(Boolean);
  }));
  for (const locale of ['ru', 'en', 'tr', 'ar']) {
    const ui = read('ui-' + locale + '.json');
    for (const key of keys) {
      assert.ok(typeof ui[key] === 'string' && ui[key].trim() && ui[key] !== key, locale + ': ' + key);
    }
  }
});
