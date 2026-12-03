import {useEffect,useRef,useState} from 'react';
import {MessageSquarePlus,X} from 'lucide-react';

export default function SuggestionForm({endpoint}: {endpoint:string}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [body,setBody]=useState(''),[trap,setTrap]=useState(''),[status,setStatus]=useState(''),[pending,setPending]=useState(false);
 const token=useRef<string|null>(null);
 useEffect(()=>()=>{if(dialog.current?.open)dialog.current.close()},[]);
 const open=()=>{setStatus('');if(!token.current)token.current=crypto.randomUUID();dialog.current?.showModal()};
 async function send(e:React.FormEvent){
  e.preventDefault();if(pending)return;
  const message=body.trim();
  if(message.length<12||message.length>1000){setStatus('Bitte schreibe zwischen 12 und 1.000 Zeichen.');return;}
  setPending(true);setStatus('');
  try{
   const r=await fetch(endpoint,{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({message,website:trap,submissionId:token.current}),signal:AbortSignal.timeout(12000)});
   const result=await r.json().catch(()=>null);
   if(!r.ok||result?.ok!==true){
    setStatus(r.status===429?'Zu viele Vorschläge in kurzer Zeit. Bitte versuche es später erneut.':'Der Vorschlag konnte nicht gesendet werden. Dein Text bleibt hier, damit du es erneut versuchen kannst.');return;
   }
   setBody('');setTrap('');token.current=null;setStatus('Vorschlag gesendet. Danke für deine Rückmeldung!');
  }catch{setStatus('Der Vorschlag konnte nicht gesendet werden. Dein Text bleibt hier, damit du es erneut versuchen kannst.');}
  finally{setPending(false);}
 }
 if(!endpoint)return null;
 return <>
  <button className="outline-button suggestion-open" onClick={open}><MessageSquarePlus size={19}/>Verbesserung vorschlagen</button>
  <dialog ref={dialog} className="suggestion-dialog" aria-labelledby="suggestion-title">
   <div className="section-heading"><h2 id="suggestion-title">Was können wir verbessern?</h2><button className="icon-button" aria-label="Schließen" onClick={()=>dialog.current?.close()}><X size={20}/></button></div>
   <p>Dein Vorschlag ist nicht öffentlich. Bitte keine Namen, Kontaktdaten oder vertraulichen Angaben eintragen.</p>
   <form onSubmit={send}><label>Dein Vorschlag<textarea rows={5} value={body} onChange={e=>{setBody(e.target.value);if(!token.current)token.current=crypto.randomUUID();}} minLength={12} maxLength={1000} required placeholder="Was fehlt oder könnte einfacher sein?"/></label>
    <div hidden aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" value={trap} onChange={e=>setTrap(e.target.value)}/></label></div>
    <button className="primary-button" type="submit" disabled={pending}>{pending?'Wird gesendet …':'Vorschlag senden'}</button>
   </form>
   {status&&<p role="status">{status}</p>}
  </dialog>
 </>;
}
