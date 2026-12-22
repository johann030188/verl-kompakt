import {useEffect} from 'react';

// Fixed-pixel/rem headings must grow with Aa too. Measure each heading so their
// existing size hierarchy is preserved, including headings added after navigation.
export default function useHeadingScale(large:boolean){
 useEffect(()=>{
  if(!large)return;
  const root=document.querySelector('.app');if(!root)return;
  const originals=new Map<HTMLElement,string>();
  const apply=()=>root.querySelectorAll<HTMLElement>('h1,h2,h3,h4,h5,h6').forEach(el=>{
   if(originals.has(el))return;
   const size=parseFloat(getComputedStyle(el).fontSize);if(!Number.isFinite(size))return;
   originals.set(el,el.style.fontSize);el.style.fontSize=(size*1.15)+'px';
  });
  apply();const observer=new MutationObserver(apply);observer.observe(root,{childList:true,subtree:true});
  return()=>{observer.disconnect();originals.forEach((value,el)=>{el.style.fontSize=value;});};
 },[large]);
}
