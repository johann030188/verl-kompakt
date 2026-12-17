import test from 'node:test';
import assert from 'node:assert/strict';
import {parseDwdWarnings,nextWarningsState,dwdWarningsURL,VERL_WARNCELL} from '../dwd-warnings.mjs';
import {warningState,WARNING_LEVELS} from './weather-warnings.mjs';

// Shape as returned by the DWD GeoServer (layer dwd:Warnungen_Gemeinden), values adapted to Verl.
const feature = (props) => ({type: 'Feature', geometry: null, properties: {WARNCELLID: VERL_WARNCELL, IDENTIFIER: '2.49.0.0.276.0.DWD.PVW.1.a', STATUS: 'Actual', MSGTYPE: 'Alert', EVENT: 'NEBEL', SEVERITY: 'Minor', EC_GROUP: 'FOG', EC_II: '59', ONSET: '2026-12-17T17:58:00Z', EXPIRES: '2026-12-18T09:00:00Z', HEADLINE: 'Amtliche WARNUNG vor NEBEL', DESCRIPTION: 'Es tritt gebietsweise Nebel mit Sichtweiten unter 150 Metern auf.', INSTRUCTION: 'Hinweis auf: mögliche starke Sichteinschränkungen. \nHandlungsempfehlungen: \nFahrverhalten anpassen', ...props}});
const answer = (...features) => ({type: 'FeatureCollection', features, totalFeatures: features.length});

test('DWD: Abfrage gilt nur für die Warnzelle „Stadt Verl“', () => {
  const u = new URL(dwdWarningsURL());
  assert.equal(u.host, 'maps.dwd.de');
  assert.equal(u.searchParams.get('typeName'), 'dwd:Warnungen_Gemeinden');
  assert.equal(u.searchParams.get('CQL_FILTER'), 'WARNCELLID=805754044');
});

test('DWD: Warnungen werden gelesen, nach Stufe sortiert, Tests und Aufhebungen ignoriert', () => {
  const items = parseDwdWarnings(answer(
    feature({}),
    feature({IDENTIFIER: 'b', EVENT: 'STURMBÖEN', SEVERITY: 'Moderate', HEADLINE: 'Amtliche WARNUNG vor STURMBÖEN'}),
    feature({IDENTIFIER: 'c', STATUS: 'Test'}),
    feature({IDENTIFIER: 'd', MSGTYPE: 'Cancel'}),
    feature({IDENTIFIER: 'e', WARNCELLID: 809275122}),
    feature({}),
  ));
  assert.deepEqual(items.map(x => [x.event, x.level]), [['STURMBÖEN', 2], ['NEBEL', 1]]);
  assert.equal(items[1].instruction, 'Hinweis auf: mögliche starke Sichteinschränkungen.\nHandlungsempfehlungen:\nFahrverhalten anpassen');
  assert.equal(items[1].expires, '2026-12-18T09:00:00.000Z');
  assert.deepEqual(parseDwdWarnings(answer()), []);
  assert.throws(() => parseDwdWarnings({error: 'x'}));
});

test('DWD: Ein fehlgeschlagener Abruf behält den letzten Stand und meldet „nicht bestätigt“', () => {
  const ok = nextWarningsState(null, {ok: true, items: parseDwdWarnings(answer(feature({})))}, new Date('2026-12-17T19:00:00Z'));
  assert.equal(ok.status, 'ok');
  const failed = nextWarningsState(ok, {ok: false, error: 'HTTP 503'}, new Date('2026-12-17T20:00:00Z'));
  assert.equal(failed.status, 'error');
  assert.equal(failed.items.length, 1);
  assert.equal(failed.checkedAt, '2026-12-17T19:00:00.000Z');
  const now = Date.parse('2026-12-17T20:05:00Z');
  assert.equal(warningState(ok, now).status, 'ok');
  assert.equal(warningState(failed, now).status, 'stale', 'Fehlgeschlagener Abruf darf nicht als „keine Warnung“ gelten');
  assert.equal(warningState({...ok, checkedAt: '2026-12-17T15:00:00Z'}, now).status, 'stale', 'Älter als drei Stunden');
  assert.equal(warningState(ok, Date.parse('2026-12-18T09:30:00Z')).items.length, 0, 'Abgelaufene Warnung wird ausgeblendet');
  assert.equal(warningState(undefined, now).status, 'none');
  assert.equal(nextWarningsState(undefined, {ok: false, error: 'x'}).items.length, 0);
  assert.ok(WARNING_LEVELS[1] && WARNING_LEVELS[4]);
});
