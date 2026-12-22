import React,{useEffect,useRef,useState} from 'react';

// Bis zu derselben Breite wie das feste Hauptmenü liegen Rubriken und Zurück-Pfeil unten beim Daumen.
const PHONE='(max-width:720px)';
// Kurze Namen, damit alle Rubriken ohne Wischen sichtbar sind.
export const SHORT_LABELS:Record<string,string>={family:'Kurse',outings:'Ausflüge',playgrounds:'Spielplätze',pools:'Bäder',services:'Übersicht',openings:'Orte',mobility:'Bus',waste:'Abfall',help:'Notfall',news:'News',archive:'Archiv',events:'Alle','saved-events':'Gemerkt',more:'Übersicht',abc:'A–Z',rathaus:'Rathaus',market:'Leihen',history:'Geschichte',sc:'SC Verl'};

export function usePhone(){
 const [phone,setPhone]=useState(()=>typeof matchMedia==='function'&&matchMedia(PHONE).matches);
 useEffect(()=>{const query=matchMedia(PHONE),update=()=>setPhone(query.matches);update();query.addEventListener('change',update);return()=>query.removeEventListener('change',update)},[]);
 return phone;
}

// Fester Block am unteren Rand. Seine Höhe wird gemeldet, damit er keinen Inhalt verdeckt.
export default function BottomDock({children}:{children:React.ReactNode}){
 const dock=useRef<HTMLDivElement>(null);
 useEffect(()=>{const element=dock.current;if(!element)return;const report=()=>document.documentElement.style.setProperty('--dock-height',element.offsetHeight+'px');report();const observer=new ResizeObserver(report);observer.observe(element);return()=>observer.disconnect()},[]);
 return <div className="bottom-dock" ref={dock}>{children}</div>;
}
