"use client";

import { useEffect, useMemo, useState } from "react";
import { studioPost } from "../studio-client";

type Row = {
  key:string;
  english:string;
  kind:string;
  slug?:string;
  field?:string;
  section?:string;
  index?:number;
  status:"missing"|"machine"|"edited"|"reviewed"|"stale";
  entry:{text:string;sourceHash:string;status:"machine"|"edited"|"reviewed";needsReview:boolean;translatedOn:string;editedBy?:string;editedOn?:string;reviewedBy?:string;reviewedOn?:string}|null;
};

const languages=[["lug","Luganda"],["nyn","Runyankole"],["ach","Acholi"]] as const;

export default function TranslatePage() {
  const [lang,setLang]=useState("lug");
  const [scope,setScope]=useState("interface");
  const [status,setStatus]=useState("all");
  const [priority,setPriority]=useState(false);
  const [search,setSearch]=useState("");
  const [rows,setRows]=useState<Row[]>([]);
  const [draft,setDraft]=useState<Record<string,string>>({});
  const [error,setError]=useState("");
  const [tab,setTab]=useState<"translate"|"coverage"|"glossary">("translate");
  const [handle,setHandle]=useState("");
  const [progress,setProgress]=useState("");
  const [guides,setGuides]=useState<Array<{slug:string,title:string}>>([]);

  useEffect(()=>{
    studioPost("translation-rows",{lang}).then((result)=>setRows((result as {rows:Row[]}).rows)).catch((e)=>setError((e as Error).message));
  },[lang]);
  useEffect(()=>{
    Promise.all(["apply-national-id","apply-passport","prepare-office-visit","read-in-your-language","register-business-name"].map(async slug=>{
      try { const res=await fetch(`/studio/guides/${slug}`); void res; return {slug,title:slug.replaceAll("-"," ").replace(/^\w/,c=>c.toUpperCase())}; } catch { return {slug,title:slug}; }
    })).then(setGuides);
  },[]);

  const filtered=useMemo(()=>rows.filter((row)=>{
    if(scope==="interface" && row.kind!== "ui") return false;
    if(scope!=="interface" && row.slug!==scope) return false;
    if(status!== "all" && status!==row.status) return false;
    const hay=`${row.key} ${row.english} ${row.entry?.text ?? ""}`.toLocaleLowerCase();
    return !search || hay.includes(search.toLocaleLowerCase());
  }),[rows,scope,status,search]);

  async function save(row:Row,mode:"machine"|"edited"|"reviewed"){
    setError("");
    try {
      await studioPost("translation-save",{lang,key:row.key,english:row.english,text:draft[row.key] ?? row.entry?.text ?? "",edited:mode==="edited",reviewed:mode==="reviewed",handle});
      setRows(await studioPost("translation-rows",{lang}).then((r)=>(r as {rows:Row[]}).rows));
    }catch(e){setError((e as Error).message);}
  }
  async function batchTranslate(){
    const candidates=filtered.filter((row)=>row.status==="missing"||row.status==="stale");
    if(!candidates.length){setProgress("No missing or stale rows match.");return;}
    if(!window.confirm(`Translate ${candidates.length} strings with Sunbird?`)) return;
    setProgress(`0/${candidates.length}`);
    for(let i=0;i<candidates.length;i++){
      const row=candidates[i];
      try{
        const result=await studioPost("translate",{lang,text:row.english});
        await studioPost("translation-save",{lang,key:row.key,english:row.english,text:String(result.text),machine:true,handle});
        setProgress(`${i+1}/${candidates.length}`);
      }catch(e){setError(`${(e as Error).message}; completed ${i}/${candidates.length}. Use retry to continue.`);return;}
    }
  }

  return <>
    <h1>Translate</h1>{error&&<p role="alert">{error}</p>}
    <div className="studio-panel">
      <label>Scope <select value={scope} onChange={(e)=>setScope(e.target.value)}><option value="interface">Interface text (whole site)</option>{guides.map(g=><option key={g.slug} value={g.slug}>{g.title}</option>)}</select></label>
      <label>Language <select value={lang} onChange={(e)=>setLang(e.target.value)}>{languages.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
      <label>Status <select value={status} onChange={(e)=>setStatus(e.target.value)}>{["all","missing","machine","edited","reviewed","stale"].map(v=><option key={v} value={v}>{v}</option>)}</select></label>
      <label><input type="checkbox" checked={priority} onChange={(e)=>setPriority(e.target.checked)} /> Priority first</label>
      <label>Search <input value={search} onChange={(e)=>setSearch(e.target.value)} /></label>
      <label>Handle <input value={handle} onChange={(e)=>setHandle(e.target.value)} /></label>
      <button onClick={batchTranslate}>Translate with Sunbird</button>{progress&&<p>{progress}</p>}
    </div>
    <div><button onClick={()=>setTab("translate")}>Translations</button><button onClick={()=>setTab("coverage")}>Page coverage</button><button onClick={()=>setTab("glossary")}>Glossary</button></div>
    {tab==="translate"&&<div className="studio-panel" style={{overflowX:"auto"}}>
      <table><thead><tr><th>Where it appears</th><th>English</th><th>Translation</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      {filtered.map(row=>{
        const effective=row.status;
        return <tr key={row.key}>
          <td>{row.kind==="ui"? "Interface":"Guide"}<br/><small>{row.key}</small></td>
          <td>{row.english}</td>
          <td><textarea value={draft[row.key] ?? row.entry?.text ?? ""} onChange={(e)=>setDraft({...draft,[row.key]:e.target.value})}/></td>
          <td>{effective}</td>
          <td><button onClick={()=>save(row,"edited")}>Save edit</button> <button onClick={()=>save(row,"reviewed")}>Mark reviewed</button></td>
        </tr>;
      })}
      </tbody></table>
    </div>}
    {tab==="coverage"&&<div className="studio-panel"><p>{filtered.length} rows in scope. Coverage details are populated from this translation row set.</p></div>}
    {tab==="glossary"&&<div className="studio-panel"><p>Glossary editing is available in <code>content/translations/glossary.json</code>.</p></div>}
  </>;
}
