"use client";

import { useEffect, useState } from "react";
import { studioPost } from "../../studio-client";

type Source={label:string;url:string;type:"official"|"secondary";accessed:string};
type DraftSection={items:string[];sources:Source[];conflicts:string[];notes:string};
type Draft={collectedOn:string|null;sections:Record<string,DraftSection>};
type Metadata={title:string;agency:string;category:string;summary:string;readMinutes:number;listed:boolean};

export default function GuideEditorClient({slug,live,draft,metadata}:{slug:string;live:unknown;draft:Draft;metadata:Metadata}) {
  const [data,setData]=useState<Draft>(draft);
  const [meta,setMeta]=useState(metadata);
  const [section,setSection]=useState("bring");
  const [reason,setReason]=useState("");
  const [reviewDue,setReviewDue]=useState("");
  const [checks,setChecks]=useState<Record<string,{text:string;checked:boolean}>>({});
  const [error,setError]=useState("");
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
  function changeItem(index:number,text:string){const old=current.items[index];if(old!==text)void studioPost("set-check",{section,text:old,checked:false});const items=[...current.items];items[index]=text;update({items});}
  function move(index:number,direction:-1|1){const items=[...current.items];const next=index+direction;if(next<0||next>=items.length)return;[items[index],items[next]]=[items[next],items[index]];update({items});}
  return <><h1>Guide editor: {slug}</h1>{error&&<p role="alert">{error}</p>}
    <details className="studio-panel"><summary>Metadata and listing</summary>
      <label>Title<input value={meta.title} onChange={(e)=>setMeta({...meta,title:e.target.value})}/></label>
      <label>Agency<input value={meta.agency} onChange={(e)=>setMeta({...meta,agency:e.target.value})}/></label>
      <label>Category<input value={meta.category} onChange={(e)=>setMeta({...meta,category:e.target.value})}/></label>
      <label>Summary<textarea value={meta.summary} onChange={(e)=>setMeta({...meta,summary:e.target.value})}/></label>
      <label>Read minutes<input type="number" value={meta.readMinutes} onChange={(e)=>setMeta({...meta,readMinutes:Number(e.target.value)})}/></label>
      <label><input type="checkbox" checked={meta.listed} onChange={(e)=>setMeta({...meta,listed:e.target.checked})}/> Listed</label>
    </details>
    <div className="studio-columns">
      <section className="studio-panel"><h2>Live content (read-only)</h2><pre>{JSON.stringify(live,null,2)}</pre></section>
      <section className="studio-panel"><h2>Draft</h2>
        <label>Section <select value={section} onChange={(e)=>setSection(e.target.value)}>{Object.keys(data.sections).map((key)=><option key={key}>{key}</option>)}</select></label>
        {current.items.map((item,index)=><div key={`${index}:${item}`}><input aria-label={`Item ${index+1} checked`} type="checkbox" checked={Boolean(checks[`${section}:${item}`]?.checked)} onChange={(e)=>setItemCheck(item,e.target.checked)} />
          <input value={item} onChange={(e)=>changeItem(index,e.target.value)} /><button onClick={()=>move(index,-1)} aria-label="Move item up">Up</button><button onClick={()=>move(index,1)} aria-label="Move item down">Down</button>
          <button onClick={()=>update({items:current.items.filter((_,i)=>i!==index)})}>Delete</button></div>)}
        <button onClick={()=>update({items:[...current.items,""]})}>Add item</button>
        <h3>Sources</h3><p>Only official sources on the allowlisted domains may verify a section.</p>
        {current.sources.map((source,index)=><fieldset key={index}><input aria-label="Source label" value={source.label} onChange={(e)=>{const sources=[...current.sources];sources[index]={...source,label:e.target.value};update({sources});}} />
          <input aria-label="Source URL" value={source.url} onChange={(e)=>{const sources=[...current.sources];sources[index]={...source,url:e.target.value};update({sources});}} />
          <select value={source.type} onChange={(e)=>{const sources=[...current.sources];sources[index]={...source,type:e.target.value as Source["type"]};update({sources});}}><option value="official">official</option><option value="secondary">secondary</option></select>
          <input aria-label="Accessed" type="date" value={source.accessed} onChange={(e)=>{const sources=[...current.sources];sources[index]={...source,accessed:e.target.value};update({sources});}} />
          <button onClick={()=>update({sources:current.sources.filter((_,i)=>i!==index)})}>Delete source</button></fieldset>)}
        <button onClick={()=>update({sources:[...current.sources,{label:"",url:"",type:"secondary",accessed:""}]})}>Add source</button>
        <h3>Conflicts</h3>{current.conflicts.map((conflict,index)=><div key={index}><input value={conflict} onChange={(e)=>{const conflicts=[...current.conflicts];conflicts[index]=e.target.value;update({conflicts});}} /><button onClick={()=>update({conflicts:current.conflicts.filter((_,i)=>i!==index)})}>Resolve/remove</button></div>)}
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
