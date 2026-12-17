// Display rules for the official DWD warnings stored in weather.json (see dwd-warnings.mjs).
export const WARNING_LEVELS={1:'Wetterwarnung (Stufe 1)',2:'Warnung vor markantem Wetter (Stufe 2)',3:'Unwetterwarnung (Stufe 3)',4:'Warnung vor extremem Unwetter (Stufe 4)'};
const MAX_AGE=3*60*60*1000;
// status: 'ok' = checked within 3 hours; 'stale' = older or failed check; 'none' = no data at all.
export function warningState(warnings,now=Date.now()){
 if(!warnings||!Array.isArray(warnings.items))return {status:'none',items:[],checkedAt:''};
 const checked=Date.parse(warnings.checkedAt);
 const fresh=warnings.status==='ok'&&Number.isFinite(checked)&&now-checked<MAX_AGE&&checked-now<10*60*1000;
 const items=warnings.items.filter(w=>!w.expires||Date.parse(w.expires)>now);
 return {status:fresh?'ok':'stale',items,checkedAt:Number.isFinite(checked)?warnings.checkedAt:'',page:warnings.page||'https://www.dwd.de/warnungen'};
}
