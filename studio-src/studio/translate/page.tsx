"use client";

import { useEffect,useState } from "react";
import { studioPost } from "../studio-client";

export default function TranslatePage() {
  const [lang,setLang]=useState("lug");
  const [slug,setSlug]=useState("apply-national-id");
  const [key,setKey]=useState("title");
  const [english,setEnglish]=useState("");
  const [text,setText]=useState("");
  const [handle,setHandle]=useState("");
  const [error,setError]=useState("");
  const [status,setStatus]=useState<Record<string,unknown>|null>(null);
  const [overrideReason,setOverrideReason]=useState("");
  useEffect(()=>{studioPost("language-status",{lang}).then(setStatus).catch((e)=>setError((e as Error).message));},[lang]);
  async function requestTranslation() {
    setError("");
    try { const result=await studioPost("translate",{lang,text:english}); setText(String(result.text)); } catch(e){setError((e as Error).message);}
  }
  async function save(mode:"machine"|"edited"|"reviewed") {
    setError("");
    try { await studioPost("translation-save",{lang,slug,key,english,text,reviewed:mode==="reviewed",edited:mode==="edited",handle}); } catch(e){setError((e as Error).message);}
  }
  async function setReady(enabled:boolean){
    setError("");
    try{await studioPost("language-ready",{lang,enabled,reason:overrideReason});setStatus(await studioPost("language-status",{lang}) as Record<string,unknown>);}catch(e){setError((e as Error).message);}
  }
  return <><h1>Translations</h1>{error&&<p role="alert">{error}</p>}
    <div className="studio-panel">
      <label>Guide slug <input value={slug} onChange={(e)=>setSlug(e.target.value)} /></label>
      <label>Language <select value={lang} onChange={(e)=>setLang(e.target.value)}><option value="lug">Luganda</option><option value="nyn">Runyankole</option><option value="ach">Acholi</option></select></label>
      <label>String key <input value={key} onChange={(e)=>setKey(e.target.value)} /></label>
    </div>
    <div className="studio-panel"><h2>Translation ready</h2><pre>{JSON.stringify(status,null,2)}</pre>
      <label>Written override reason (only for incomplete translations)<input value={overrideReason} onChange={(e)=>setOverrideReason(e.target.value)} /></label>
      <button onClick={()=>setReady(true)}>Enable translationReady</button><button onClick={()=>setReady(false)}>Disable translationReady</button>
    </div>
    <div className="studio-columns"><section className="studio-panel"><h2>English</h2><textarea value={english} onChange={(e)=>setEnglish(e.target.value)} /><button onClick={requestTranslation}>Translate (confirmed request)</button></section>
      <section className="studio-panel"><h2>Translation</h2><textarea value={text} onChange={(e)=>setText(e.target.value)} /><label>Handle <input value={handle} onChange={(e)=>setHandle(e.target.value)} /></label><button onClick={()=>save("machine")}>Save machine translation</button><button onClick={()=>save("edited")}>Save human edit</button><button onClick={()=>save("reviewed")}>Mark reviewed</button></section></div>
  </>;
}
