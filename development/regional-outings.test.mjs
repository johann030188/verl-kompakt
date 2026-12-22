import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {searchApp} from './app-search.mjs';

const read = file => JSON.parse(fs.readFileSync(new URL('../'+file,import.meta.url), 'utf8'));
const familyGuide = read('family-guide.json');
const regional = familyGuide.outings.filter(item => item.regional === true);
const languages = ['ru', 'en', 'tr', 'ar'];

test('Regionale Ausflugsziele: höchstens acht, eindeutige eigene Originalseiten, lokale Ziele bleiben', () => {
  assert.ok(regional.length > 0 && regional.length <= 8);
  assert.ok(familyGuide.outings.some(item => item.id === 'wassererlebnisweg-oelbach' && !item.regional));
  assert.equal(new Set(familyGuide.outings.map(item => item.id)).size, familyGuide.outings.length);
  assert.equal(new Set(regional.map(item => item.sourceURL)).size, regional.length);
  for (const item of regional) {
    const source = new URL(item.sourceURL);
    assert.equal(source.protocol, 'https:');
    assert.ok(!source.username && !source.password);
    assert.ok(item.location);
    assert.ok(item.setting === 'Drinnen' || item.setting === 'Draußen');
    assert.ok(typeof item.free === 'boolean' || item.free === null);
    assert.equal(item.minAge, null);
    assert.equal(item.maxAge, null);
    assert.ok(Number.isFinite(Date.parse(item.checkedAt)));
    assert.ok(searchApp(item.title, {familyGuide}).some(hit =>
      hit.id === item.id && hit.section === 'outings' && hit.url === item.sourceURL));
  }
  assert.ok(searchApp('Ausflugsziele rund um Verl', {familyGuide}).some(hit => hit.id === 'ausflug-holter-wald'));
});

test('Regionale Karten und Abschnittsüberschriften haben vier Sprachfassungen', () => {
  const keys = ['Ausflugsziele rund um Verl', 'Ausflugsziele in Verl',
    ...regional.flatMap(({title, description, assessment, caution}) => [title, description, assessment, caution].filter(Boolean))];
  for (const language of languages) {
    const dictionary = read('ui-'+language+'.json');
    for (const key of keys) assert.ok(dictionary[key]?.trim(), language+': '+key);
  }
});
