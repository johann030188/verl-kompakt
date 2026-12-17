// Compare words after normalising accents, punctuation and common German spellings.
export const searchNormal = value => String(value ?? '').toLocaleLowerCase('de')
 .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u')
 .replace(/[’'‘`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const stop = new Set(['wo','wie','wann','hat','haben','die','der','das','ist','sind','fur','mit','von','und','in','ich','suche']);
export function wordDistance(a, b) {
 const rows = Array.from({length:a.length+1}, () => new Array(b.length+1));
 for(let i=0;i<=a.length;i++) rows[i][0]=i;
 for(let j=0;j<=b.length;j++) rows[0][j]=j;
 for(let i=1;i<=a.length;i++) for(let j=1;j<=b.length;j++) {
  rows[i][j]=Math.min(rows[i-1][j]+1,rows[i][j-1]+1,rows[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1]) rows[i][j]=Math.min(rows[i][j],rows[i-2][j-2]+1);
 }
 return rows[a.length][b.length];
}
export function searchScore(query, text) {
 const q=searchNormal(query), hay=searchNormal(text);
 if(!q) return 1;
 if(!hay) return 0;
 if(q===hay) return 100;
 // A match at the start of a word ("Laub" in "Laub und Rasenschnitt") ranks above one inside a word ("Urlaub").
 if(hay.includes(q)) return (' '+hay).includes(' '+q)?80:72;
 const words=hay.split(' '), compact=hay.replaceAll(' ',''), joined=q.replaceAll(' ','');
 if(joined.length>=3&&compact.includes(joined)) return 70;
 const wholeLimit=/\d/.test(joined)||joined.length<4?0:joined.length<8?1:2;
 if(wholeLimit&&Math.abs(joined.length-compact.length)<=wholeLimit&&wordDistance(joined,compact)<=wholeLimit&&(joined.length>4||[...joined].sort().join('')===[...compact].sort().join(''))) return 45;
 const tokens=q.split(' ').filter(t=>!stop.has(t));
 if(!tokens.length) return 0;
 const candidates=[...new Set([...words,...words.slice(0,-1).map((w,i)=>w+words[i+1])])];
 let fuzzy=false;
 for(const token of tokens) {
  if(words.some(w=>w===token||(token.length>=3&&w.startsWith(token)))) continue;
  const max=/\d/.test(token)||token.length<4?0:token.length<8?1:2;
  // Four-letter words only tolerate swapped letters ("luab" → "Laub"), otherwise "Laub" would also find "laut".
  const close=w=>token.length===4?w.length===4&&[...w].sort().join('')===[...token].sort().join('')&&wordDistance(token,w)<=1:Math.abs(w.length-token.length)<=max&&wordDistance(token,w)<=max;
  if(!max||!candidates.some(close)) return 0;
  fuzzy=true;
 }
 return fuzzy?25:55;
}
