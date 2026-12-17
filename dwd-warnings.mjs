// Official weather warnings of the Deutscher Wetterdienst (DWD) for the town of Verl.
// Source: DWD GeoServer (open data, "Quelle: Deutscher Wetterdienst"), layer dwd:Warnungen_Gemeinden,
// warn cell 805754044 = "Stadt Verl". The layer lists only cells with a current warning, so an empty
// answer means: no warning for Verl at the time of the check.
export const VERL_WARNCELL = 805754044;
export const DWD_WARNINGS_PAGE = 'https://www.dwd.de/DE/wetter/warnungen_gemeinden/warnWetter_node.html?ort=Verl';
const FIELDS = 'WARNCELLID,IDENTIFIER,STATUS,MSGTYPE,EVENT,SEVERITY,EC_GROUP,EC_II,SENT,EFFECTIVE,ONSET,EXPIRES,HEADLINE,DESCRIPTION,INSTRUCTION';
const LEVEL = {Minor: 1, Moderate: 2, Severe: 3, Extreme: 4};

export function dwdWarningsURL(cell = VERL_WARNCELL) {
  const u = new URL('https://maps.dwd.de/geoserver/dwd/ows');
  for (const [k, v] of Object.entries({service: 'WFS', version: '2.0.0', request: 'GetFeature', typeName: 'dwd:Warnungen_Gemeinden', outputFormat: 'application/json', CQL_FILTER: 'WARNCELLID=' + cell, propertyName: FIELDS})) u.searchParams.set(k, v);
  return u.href;
}

const text = (value, max = 1200) => String(value ?? '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim().slice(0, max);
const time = value => { const t = Date.parse(value); return Number.isFinite(t) ? new Date(t).toISOString() : null; };

// Turns the GeoJSON answer into a short, sorted list. Throws on an unexpected answer, so that the caller
// keeps the last confirmed state instead of reporting "no warning".
export function parseDwdWarnings(json, cell = VERL_WARNCELL) {
  if (!json || json.type !== 'FeatureCollection' || !Array.isArray(json.features)) throw Error('Unerwartete Antwort des DWD');
  const seen = new Set(), items = [];
  for (const f of json.features) {
    const p = f?.properties || {};
    if (Number(p.WARNCELLID) !== cell || p.STATUS !== 'Actual' || p.MSGTYPE === 'Cancel' || !LEVEL[p.SEVERITY] || !p.EVENT || !p.HEADLINE) continue;
    const id = text(p.IDENTIFIER, 200) || [p.EVENT, p.ONSET].join('|');
    if (seen.has(id)) continue;
    seen.add(id);
    items.push({id, event: text(p.EVENT, 80), severity: p.SEVERITY, level: LEVEL[p.SEVERITY], group: text(p.EC_GROUP, 60), onset: time(p.ONSET) || time(p.EFFECTIVE), expires: time(p.EXPIRES), headline: text(p.HEADLINE, 200), description: text(p.DESCRIPTION), instruction: text(p.INSTRUCTION)});
  }
  return items.sort((a, b) => b.level - a.level || String(a.onset).localeCompare(String(b.onset)));
}

// New warnings state for weather.json. On failure the last confirmed items stay, marked with the failure.
export function nextWarningsState(previous, result, now = new Date()) {
  const checkedAt = now.toISOString();
  if (result.ok) return {source: 'Deutscher Wetterdienst', area: 'Stadt Verl', warncell: VERL_WARNCELL, page: DWD_WARNINGS_PAGE, status: 'ok', checkedAt, items: result.items};
  return {source: 'Deutscher Wetterdienst', area: 'Stadt Verl', warncell: VERL_WARNCELL, page: DWD_WARNINGS_PAGE, items: [], ...(previous || {}), status: 'error', failedAt: checkedAt, error: text(result.error, 160)};
}
