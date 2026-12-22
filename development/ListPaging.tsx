import {useState} from 'react';

// Every filter/search runs on the complete list; only rendering is limited.
export function useListLimit(key:string){
 const [page,setPage]=useState({key,limit:10});
 const limit=page.key===key?page.limit:10;
 return [limit,()=>setPage({key,limit:limit+10})] as const;
}
export function MoreItems({shown,total,onMore,controls}:any){
 return shown<total?<button type="button" className="outline-button list-more" aria-controls={controls} onClick={onMore}>Mehr anzeigen</button>:null;
}
