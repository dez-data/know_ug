"use client";

import { useState } from "react";
import { studioPost } from "../studio-client";

export default function TranslatePage() {
  const [lang,setLang]=useState("lug");
  const [slug,setSlug]=useState("apply-national-id");
  const [key,setKey]=useState("title");
  const [english,setEnglish]=useState("");
  const [text,setText]=useState("");
  const [handle,setHandle]=useState("");
  const [error,setError]=useState("");
  async function requestTranslation() {
    setError("");
    try { const result=await studioPost("translate",{lang,text:english}); setText(String(result.text)); } catch(e){setError((e as Error).message);}
  }
  async function save(reviewed:boolean) {
    setError("");
    try { await studioPost("translation-save",{lang,slug,key,english,text,reviewed,handle}); } catch(e){setError((e as Error).message);}
  }
  return <><h1>Translations</h1>{error&&<p role="alert">{error}</p>}
    <div className="studio-panel">
      <label>Guide slug <input value={slug} onChange={(e)=>setSlug(e.target.value)} /></label>
      <label>Language <select value={lang} onChange={(e)=>setLang(e.target.value)}><option value="lug">Luganda</option><option value="nyn">Runyankole</option><option value="ach">Acholi</option></select></label>
      <label>String key <input value={key} onChange={(e)=>setKey(e.target.value)} /></label>
    </div>
    <div className="studio-columns"><section className="studio-panel"><h2>English</h2><textarea value={english} onChange={(e)=>setEnglish(e.target.value)} /><button onClick={requestTranslation}>Translate (confirmed request)</button></section>
      <section className="studio-panel"><h2>Translation</h2><textarea value={text} onChange={(e)=>setText(e.target.value)} /><label>Reviewer handle <input value={handle} onChange={(e)=>setHandle(e.target.value)} /></label><button onClick={()=>save(false)}>Save machine translation</button> <button onClick={()=>save(true)}>Mark reviewed</button></section></div>
  </>;
}
