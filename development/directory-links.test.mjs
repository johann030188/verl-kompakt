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
