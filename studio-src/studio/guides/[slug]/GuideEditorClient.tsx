"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { studioPost } from "../../studio-client";

type Source={label:string;url:string;type:"official"|"secondary";accessed:string};
type DraftSection={items:string[];sources:Source[];conflicts:string[];notes:string};
type Draft={collectedOn:string|null;sections:Record<string,DraftSection>};
type Metadata={title:string;agency:string;category:string;summary:string;readMinutes:number;kind:"process"|"general";listed:boolean};

export default function GuideEditorClient({slug,guides,isVerifier,live,draft,metadata}:{slug:string;guides:string[];isVerifier:boolean;live:unknown;draft:Draft;metadata:Metadata}) {
  const router=useRouter();
  const [data,setData]=useState<Draft>(draft);
  const [meta,setMeta]=useState(metadata);
  const [section,setSection]=useState("bring");
  const [reason,setReason]=useState("");
  const [reviewDue,setReviewDue]=useState("");
  const [checks,setChecks]=useState<Record<string,{text:string;checked:boolean}>>({});
  const [error,setError]=useState("");
  const [importText,setImportText]=useState("");
  useEffect(()=>{studioPost("checks-load").then((r)=>setChecks(r.checks as typeof checks)).catch(()=>{});},[]);
  const current=data.sections[section];
  function update(patch:Partial<DraftSection>) { setData({...data,sections:{...data.sections,[section]:{...current,...patch}}}); }
  async function saveDraft(){setError("");try{await studioPost("save-draft",{slug,draft:data,metadata:meta});}catch(e){setError((e as Error).message);}}
  async function setItemCheck(item:string,checked:boolean){await studioPost("set-check",{section,text:item,checked});setChecks({...checks,[`${section}:${item}`]:{text:item,checked}});}
  async function promote(){setError("");try{
    const checked=current.items.filter((item)=>checks[`${section}:${item}`]?.text===item&&checks[`${section}:${item}`]?.checked);
    await studioPost("promote",{slug,section,checked,reviewDueDate:reviewDue});}catch(e){setError((e as Error).message);}
  }
  async function takeDown(){setError("");try{await studioPost("takedown",{slug,section,reason});}catch(e){setError((e as Error).message);}}
  async function uploadImport(file?:File) { if(file) setImportText(await file.text()); }
  function changeItem(index:number,text:string){const old=current.items[index];if(old!==text)void studioPost("set-check",{section,text:old,checked:false});const items=[...current.items];items[index]=text;update({items});}
  function move(index:number,direction:-1|1){const items=[...current.items];const next=index+direction;if(next<0||next>=items.length)return;[items[index],items[next]]=[items[next],items[index]];update({items});}
  return <><h1>Guide editor: {slug}</h1><label>Current editor <select value={slug} onChange={(e)=>router.push(`/studio/guides/${e.target.value}?guide=${e.target.value}`)}>{guides.map((guide)=><option key={guide} value={guide}>{guide}</option>)}</select></label>{error&&<p role="alert">{error}</p>}
    <details className="studio-panel"><summary>Import draft into this guide</summary>
      <label>Import JSON file<input type="file" accept=".json,application/json" onChange={(e)=>void uploadImport(e.target.files?.[0])}/></label>
      <label>Paste JSON<textarea value={importText} onChange={(e)=>setImportText(e.target.value)} /></label>
      <button onClick={async()=>{try{const result=await studioPost("import-this-guide",{slug,text:importText});if(!result.ok)throw new Error((result.reasons as string[]|undefined)?.join(" ") ?? "Import rejected.");setError("");}catch(e){setError((e as Error).message)}}}>Check import for this guide</button>
      <button onClick={async()=>{try{await studioPost("import-this-guide-apply",{slug,text:importText});setError("");router.refresh();}catch(e){setError((e as Error).message)}}}>Apply draft import</button>
    </details>
    <button onClick={async()=>{try{
      const result=await studioPost("change-get",{itemId:`guide:${slug}`});
      const change=result.change as {kind:string;files:string[]};
      const loss=change.kind==="New" ? `Delete new guide file(s):\n${change.files.join("\n")}` : `Restore committed versions for:\n${change.files.join("\n")}`;
      if(!window.confirm(`${loss}\n\nDiscard this guide's changes?`))return;
      await studioPost("discard-change",{slug});
      router.push("/studio/guides");
    }catch(e){setError((e as Error).message)}}}>Discard my changes to this guide</button>
    <details className="studio-panel"><summary>Metadata and listing</summary>
      <label>Title<input value={meta.title} onChange={(e)=>setMeta({...meta,title:e.target.value})}/></label>
      <label>Agency<input value={meta.agency} onChange={(e)=>setMeta({...meta,agency:e.target.value})}/></label>
      <label>Category<input value={meta.category} onChange={(e)=>setMeta({...meta,category:e.target.value})}/></label>
      <label>Summary<textarea value={meta.summary} onChange={(e)=>setMeta({...meta,summary:e.target.value})}/></label>
      <label>Read minutes<input type="number" value={meta.readMinutes} onChange={(e)=>setMeta({...meta,readMinutes:Number(e.target.value)})}/></label>
      <label>Kind<select value={meta.kind} onChange={(e)=>setMeta({...meta,kind:e.target.value as Metadata["kind"]})}><option value="process">process</option><option value="general">general</option></select></label>
      <label><input type="checkbox" checked={meta.listed} disabled={!isVerifier && !meta.listed} onChange={(e)=>setMeta({...meta,listed:e.target.checked})}/> Listed</label>{!isVerifier&&<small>Only verifiers may list a guide. {meta.listed?"This guide is already listed.":"Listing this guide is disabled."}</small>}
    </details>
    <div className="studio-columns">
      <section className="studio-panel"><h2>Live content (read-only)</h2><pre>{JSON.stringify(live,null,2)}</pre></section>
      <section className="studio-panel"><h2>Draft</h2>
        <label>Section <select value={section} onChange={(e)=>setSection(e.target.value)}>{Object.keys(data.sections).map((key)=><option key={key}>{key}</option>)}</select></label>
        {current.items.map((item,index)=><div className="studio-editor-item" key={`${index}:${item}`}><input aria-label={`Item ${index+1} checked`} type="checkbox" checked={Boolean(checks[`${section}:${item}`]?.checked)} onChange={(e)=>setItemCheck(item,e.target.checked)} />
          <input value={item} onChange={(e)=>changeItem(index,e.target.value)} /><button onClick={()=>move(index,-1)} aria-label="Move item up">Up</button><button onClick={()=>move(index,1)} aria-label="Move item down">Down</button>
          <button onClick={()=>update({items:current.items.filter((_,i)=>i!==index)})}>Delete</button></div>)}
        <button onClick={()=>update({items:[...current.items,""]})}>Add item</button>
        <h3>Sources</h3><p>Only official sources on the allowlisted domains may verify a section.</p>
        {current.sources.map((source,index)=><fieldset className="studio-source-row" key={index}><input aria-label="Source label" value={source.label} onChange={(e)=>{const sources=[...current.sources];sources[index]={...source,label:e.target.value};update({sources});}} />
          <input aria-label="Source URL" value={source.url} onChange={(e)=>{const sources=[...current.sources];sources[index]={...source,url:e.target.value};update({sources});}} />
          <select value={source.type} onChange={(e)=>{const sources=[...current.sources];sources[index]={...source,type:e.target.value as Source["type"]};update({sources});}}><option value="official">official</option><option value="secondary">secondary</option></select>
          <input aria-label="Accessed" type="date" value={source.accessed} onChange={(e)=>{const sources=[...current.sources];sources[index]={...source,accessed:e.target.value};update({sources});}} />
          <button onClick={()=>update({sources:current.sources.filter((_,i)=>i!==index)})}>Delete source</button></fieldset>)}
        <button onClick={()=>update({sources:[...current.sources,{label:"",url:"",type:"secondary",accessed:""}]})}>Add source</button>
        <h3>Conflicts</h3>{current.conflicts.map((conflict,index)=><div className="studio-conflict-row" key={index}><input value={conflict} onChange={(e)=>{const conflicts=[...current.conflicts];conflicts[index]=e.target.value;update({conflicts});}} /><button onClick={()=>update({conflicts:current.conflicts.filter((_,i)=>i!==index)})}>Resolve/remove</button></div>)}
        <button onClick={()=>update({conflicts:[...current.conflicts,""]})}>Add conflict</button>
        <label>Notes<textarea value={current.notes} onChange={(e)=>update({notes:e.target.value})}/></label>
      </section>
    </div>
    <button onClick={saveDraft}>Save draft</button>
    <label>Review due date <input type="date" value={reviewDue} onChange={(e)=>setReviewDue(e.target.value)} /></label>
    <button className="primary" onClick={promote}>Verify and promote</button>
    <label htmlFor="reason">Takedown reason</label><textarea id="reason" value={reason} onChange={(e)=>setReason(e.target.value)} /><button onClick={takeDown}>Take down</button>
  </>;
}
