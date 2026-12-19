import test from 'node:test';
import assert from 'node:assert/strict';
import {departureView, departureAge, FRESH_MINUTES} from './departures.mjs';

const T = Date.parse('2026-12-18T09:00:00Z'), iso = m => new Date(T + m * 60000).toISOString();
const snapshot = (checkedMin) => ({checkedAt: iso(checkedMin), sourceTime: iso(checkedMin), rows: [
  {id: 'a', line: 'S18', direction: 'Bielefeld', departureAt: iso(5), scheduledAt: iso(5), hasRealtime: false, delayMinutes: null},
  {id: 'b', line: '85', direction: 'Schloß Holte', departureAt: iso(17), scheduledAt: iso(15), hasRealtime: true, delayMinutes: 2},
  {id: 'c', line: '73', direction: 'Gütersloh', departureAt: iso(-3), scheduledAt: iso(-3), hasRealtime: false, delayMinutes: null},
]});

test('Bus: frischer Stand zeigt Echtzeit-Prognose mit Planzeit und Fahrplanzeiten getrennt', () => {
  const view = departureView(snapshot(-2), T);
  assert.equal(view.state, 'fresh');
  assert.deepEqual(view.rows.map(r => [r.id, r.mode]), [['a', 'timetable'], ['b', 'realtime']]);
  const rt = view.rows[1];
  assert.equal(rt.at, iso(17));
  assert.equal(rt.scheduledAt, iso(15));
  assert.equal(rt.delayMinutes, 2);
  assert.equal(view.rows[0].delayMinutes, null);
});

test('Bus: älterer Stand zeigt nur Fahrplanzeiten, ohne Verspätung', () => {
  const view = departureView(snapshot(-(FRESH_MINUTES + 20)), T);
  assert.equal(view.state, 'stale');
  assert.ok(view.rows.every(r => r.mode === 'timetable' && r.delayMinutes === null));
  assert.equal(view.rows.find(r => r.id === 'b').at, iso(15), 'Planzeit statt alter Prognose');
  // A trip whose scheduled time has passed is gone, even if an old forecast said later.
  const later = departureView(snapshot(-40), T + 16 * 60000);
  assert.deepEqual(later.rows.map(r => r.id), []);
});

test('Bus: fehlender Zeitstand ist kein Abfahrtsstand; Alter nimmt den älteren Zeitpunkt', () => {
  assert.equal(departureView({rows: snapshot(0).rows}, T).state, 'missing');
  assert.equal(departureView(null, T).rows.length, 0);
  assert.equal(departureAge({checkedAt: iso(-1), sourceTime: iso(-30)}, T), 30);
});
