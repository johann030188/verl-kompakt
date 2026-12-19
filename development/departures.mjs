// Bus departures from the published snapshot (departures.json, refreshed by the hourly workflow).
// Realtime forecasts are only shown while the snapshot is fresh. An older snapshot still lists the
// timetable times of the remaining trips, clearly marked as timetable, without delays.
export const FRESH_MINUTES = 10;

const ms = value => { const t = Date.parse(value); return Number.isFinite(t) ? t : NaN; };

export function departureAge(snapshot, now = Date.now()) {
  const checked = ms(snapshot?.checkedAt);
  if (!Number.isFinite(checked)) return Infinity;
  const source = ms(snapshot?.sourceTime);
  return Math.max(now - checked, Number.isFinite(source) ? now - source : 0) / 60000;
}

export function departureView(snapshot, now = Date.now(), limit = 12) {
  const age = departureAge(snapshot, now);
  if (!Number.isFinite(age)) return {state: 'missing', age, rows: []};
  const fresh = age <= FRESH_MINUTES;
  const rows = [];
  for (const r of Array.isArray(snapshot?.rows) ? snapshot.rows : []) {
    const scheduled = ms(r.scheduledAt), predicted = ms(r.departureAt);
    const plan = Number.isFinite(scheduled) ? scheduled : predicted;
    const realtime = fresh && r.hasRealtime === true && Number.isFinite(predicted);
    const shown = realtime ? predicted : plan;
    if (!Number.isFinite(shown) || shown < now - 30000) continue;
    const delay = realtime && Number.isFinite(r.delayMinutes) ? r.delayMinutes : null;
    rows.push({
      id: r.id, line: r.line, direction: r.direction, platform: r.platform || '', supplement: r.supplement || '',
      mode: realtime ? 'realtime' : 'timetable',
      at: new Date(shown).toISOString(),
      scheduledAt: Number.isFinite(plan) ? new Date(plan).toISOString() : null,
      delayMinutes: delay
    });
  }
  rows.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  return {state: fresh ? 'fresh' : 'stale', age, rows: rows.slice(0, limit)};
}
