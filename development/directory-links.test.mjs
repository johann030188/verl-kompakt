import test from 'node:test';
import assert from 'node:assert/strict';
import {classify,directoryLinkURLs,checkLink,nextLinkState,shouldRecheck} from '../directory-links-source.mjs';
import {linkIssue,openingDirectory} from './opening-directory.mjs';
import fs from 'node:fs';

const read=name=>JSON.parse(fs.readFileSync(new URL('../'+name+'.json',import.meta.url)));
const day=86400000;

test('link status: deleted pages, blocked bots and errors are told apart', () => {
  assert.equal(classify(200), 'ok');
  assert.equal(classify(301), 'ok');
  assert.equal(classify(404), 'gone');
  assert.equal(classify(410), 'gone');
  assert.equal(classify(403), 'blocked', 'a refused robot says nothing about the page');
  assert.equal(classify(429), 'blocked');
  assert.equal(classify(503), 'error');
});

test('link check falls back to GET and reports network errors without throwing', async () => {
  const calls = [];
  const fake = async (url, init) => { calls.push(init.method); return {status: init.method === 'HEAD' ? 405 : 200}; };
  assert.deepEqual(await checkLink('https://example.org/', fake), {status: 'ok', code: 200});
  assert.deepEqual(calls, ['HEAD', 'GET']);
  const broken = async () => { throw Object.assign(new Error('fetch failed'), {cause: {code: 'ENOTFOUND'}}); };
  assert.deepEqual(await checkLink('https://example.org/', broken), {status: 'error', error: 'ENOTFOUND'});
});

test('failure start is kept across days and cleared by a working check; hint only after three days', () => {
  const url = 'https://example.org/praxis';
  const d1 = new Date('2026-12-10T10:00:00Z');
  let state = nextLinkState({}, {[url]: {status: 'ok', code: 200}}, d1);
  assert.equal(state.links[url].lastOkAt, d1.toISOString());
  state = nextLinkState(state, {[url]: {status: 'gone', code: 404}}, new Date(d1.getTime() + day));
  state = nextLinkState(state, {[url]: {status: 'error'}}, new Date(d1.getTime() + 2 * day));
  assert.equal(state.links[url].failingSince, new Date(d1.getTime() + day).toISOString());
  assert.equal(state.links[url].lastOkAt, d1.toISOString());
  assert.equal(linkIssue(state, url, new Date(d1.getTime() + 3 * day)), null, 'two days: no hint yet');
  assert.deepEqual(linkIssue(state, url, new Date(d1.getTime() + 4.5 * day)), {status: 'error', since: '2026-12-11'});
  const blocked = nextLinkState(state, {[url]: {status: 'blocked', code: 403}}, new Date(d1.getTime() + 5 * day));
  assert.equal(blocked.links[url].failingSince, undefined);
  assert.equal(linkIssue(blocked, url, new Date(d1.getTime() + 9 * day)), null);
});

test('checks run at most about once a day', () => {
  const now = new Date('2026-12-17T14:00:00Z');
  assert.equal(shouldRecheck({}, now), true);
  assert.equal(shouldRecheck({checkedAt: '2026-12-17T03:00:00Z'}, now), false);
  assert.equal(shouldRecheck({checkedAt: '2026-12-16T13:00:00Z'}, now), true);
});

test('all directory source pages are checked once, and a lasting failure marks the entry', () => {
  const extras = JSON.parse(fs.readFileSync(new URL('./directory-extras.json', import.meta.url)));
  const urls = directoryLinkURLs(extras, read('restaurants'));
  assert.equal(new Set(urls).size, urls.length);
  assert.ok(urls.length >= 80 && urls.every(u => u.startsWith('https://')));
  const target = extras.find(x => x.sourceURL.startsWith('https://'));
  const now = new Date('2026-12-20T12:00:00Z');
  const links = {links: {[new URL(target.sourceURL).href]: {status: 'gone', code: 404, failingSince: '2026-12-15T12:00:00Z'}}};
  const rows = openingDirectory(read('opening-hours'), read('restaurants'), links, now);
  assert.deepEqual(rows.find(x => x.id === target.id).sourceIssue, {status: 'gone', since: '2026-12-15'});
  assert.ok(rows.filter(x => x.sourceIssue).length >= 1);
  assert.equal(openingDirectory(read('opening-hours'), read('restaurants')).filter(x => x.sourceIssue).length, 0);
});

test('Notdienste: Telefonnummer wird auf der offiziellen Seite gefunden, auch mit Leerzeichen oder Schrägstrich', async () => {
  const {phonePattern, confirmedPhones, checkPhones} = await import('../directory-links-source.mjs');
  const html = '<p>Notruf <strong>112</strong></p><p>Giftnotruf: 0228&nbsp;19240</p><p>Krisendienst 05241 / 53 13 00</p><p>Bereitschaft 116117</p>';
  assert.deepEqual(confirmedPhones(html, ['112', '0228 19240', '05241 531300', '0800 1110111']), ['022819240', '05241531300', '112']);
  // 112 steckt nicht in längeren Nummern wie 0112345 oder 116117.
  assert.equal(phonePattern('112').test('Tel. 0112345'), false);
  assert.equal(phonePattern('112').test('116117'), false);
  assert.equal(phonePattern('12'), null);
  assert.deepEqual(await checkPhones('https://example.org/', ['112'], async () => ({status: 200, text: async () => html})), ['112']);
  assert.equal(await checkPhones('https://example.org/', ['112'], async () => ({status: 404, text: async () => ''})), null);
  assert.equal(await checkPhones('https://example.org/', ['112'], async () => { throw new Error('offline'); }), null);
});

test('Notdienste: bestätigte Nummern bleiben mit ihrer Prüfzeit erhalten, die App nutzt nur passende Nummern', async () => {
  const {phoneConfirmedAt} = await import('./opening-directory.mjs');
  const url = 'https://example.org/notfall';
  const first = nextLinkState({}, {[url]: {status: 'ok', code: 200, phones: ['112']}}, new Date('2027-01-02T08:00:00Z'));
  assert.deepEqual(first.links[url].phones, ['112']);
  assert.equal(first.links[url].phonesAt, '2027-01-02T08:00:00.000Z');
  // Fällt der Inhaltsabruf einmal aus, bleibt die letzte Bestätigung mit ihrer alten Zeit stehen.
  const second = nextLinkState(first, {[url]: {status: 'ok', code: 200}}, new Date('2027-01-03T08:00:00Z'));
  assert.equal(second.links[url].phonesAt, '2027-01-02T08:00:00.000Z');
  assert.equal(phoneConfirmedAt(second, url, '112'), '2027-01-02T08:00:00.000Z');
  assert.equal(phoneConfirmedAt(second, url, '116117'), null);
  assert.equal(phoneConfirmedAt(second, 'https://example.org/anders', '112'), null);
  // Ist die Nummer nicht mehr auf der Seite, gibt es keine Bestätigung.
  const third = nextLinkState(second, {[url]: {status: 'ok', code: 200, phones: []}}, new Date('2027-01-04T08:00:00Z'));
  assert.equal(phoneConfirmedAt(third, url, '112'), null);
});
