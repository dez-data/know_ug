"use client";

import { useEffect, useMemo, useState } from "react";
import labelsConfig from "@/content/config/ui-key-labels.json";
import { runTranslationBatch, translationProblems } from "@/lib/studio/translation";
import { studioPost } from "../studio-client";
import { glossaryWarnings, loadGlossary, type Glossary } from "@/lib/glossary";
import { calculateCoverage, coveragePercent } from "@/lib/studio/page-coverage";
import { parseTranslationCsv, writeTranslationCsv, type CsvRow } from "@/lib/studio/csv";

type Row={
 key:string;english:string;kind:string;slug?:string;field?:string;section?:string;index?:number;location?:string;
 status:"missing"|"machine"|"edited"|"reviewed"|"stale";
 entry:{text:string;status:"machine"|"edited"|"reviewed";sourceHash:string;needsReview:boolean;translatedOn:string}|null;
};

const languages=[["lug","Luganda"],["nyn","Runyankole"],["ach","Acholi"]] as const;

function keyLabel(key:string){
  const raw=key.startsWith("ui:")?key.slice(3):key;
  const prefix=raw.split(".")[0];
  const labels=labelsConfig as unknown as Record<string,string>;
  const readable=(labels[prefix] ?? "Other");
  const rest=raw.includes(".")?raw.slice(raw.indexOf(".")+1):raw;
  const words=rest.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/[._-]+/g," ").trim();
  return {label:readable,rest:words};
}

function Highlight({text,glossary}:{text:string;glossary:Glossary}) {
  const terms=["NIRA","URSB","National ID","Crane","Know Uganda",...Object.keys(glossary)];
  const pattern=new RegExp(`(\\{[^{}]+\\}|${terms.map(term=>term.replace(/[.*+?^${}()|[\\]\\]/g,"\\$&")).join("|")})`,"g");
  return <>{text.split(pattern).map((part,index)=>(terms.some(term=>part.toLowerCase()===term.toLowerCase())||/^\{[^{}]+\}$/.test(part))?<mark key={index}>{part}</mark>:part)}</>;
}

export default function TranslatePage(){
 const [lang,setLang]=useState<"lug"|"nyn"|"ach">(()=>{
   if(typeof window==="undefined") return "lug";
   const value=new URLSearchParams(window.location.search).get("lang");
   return value==="nyn"||value==="ach"||value==="lug"?value:"lug";
 });
 const [scope,setScope]=useState(()=>{
   if(typeof window==="undefined") return "interface";
   return new URLSearchParams(window.location.search).get("guide") ?? "interface";
 });
 const [status,setStatus]=useState("all");
 const [priority,setPriority]=useState(false);
 const [search,setSearch]=useState("");
 const [rows,setRows]=useState<Row[]>([]);
 const [draft,setDraft]=useState<Record<string,string>>({});
 const [error,setError]=useState("");
 const [progress,setProgress]=useState("");
 const [failures,setFailures]=useState<Array<{key:string;reason:string}>>([]);
 const [guides,setGuides]=useState<Array<{slug:string,title:string}>>([]);
 const [handle,setHandle]=useState("");
 const [reviewers,setReviewers]=useState<Record<string,string[]>>({});
 const [tab,setTab]=useState<"rows"|"glossary"|"coverage"|"readiness">("rows");
 const [glossary,setGlossary]=useState<Glossary>({});
 const [maintainers,setMaintainers]=useState<string[]>([]);
 const [readiness,setReadiness]=useState<{ready:boolean;complete:boolean;uiReviewed:number;uiTotal:number;guideReviewed:number;guideTotal:number;statusCounts:Record<string,number>;total:number;currentReady:boolean}|null>(null);
 const [overrideReason,setOverrideReason]=useState("");
 const [csvMessage,setCsvMessage]=useState("");

 useEffect(()=>{
   const params=new URLSearchParams(window.location.search);
   params.set("lang",lang);params.set("guide",scope);
   window.history.replaceState(null,"",`${window.location.pathname}?${params.toString()}`);
 },[lang,scope]);

 useEffect(()=>{
   studioPost("translation-rows",{lang}).then((r)=>setRows((r as {rows:Row[]}).rows)).catch((e)=>setError((e as Error).message));
   studioPost("guides-list").then((r)=>setGuides((r as {guides:Array<{slug:string,title:string}>}).guides)).catch(()=>{});
   studioPost("studio-config").then((r)=>{const config=r as {handle:string;reviewers:Record<string,string[]>;maintainers:string[]};setHandle(config.handle);setReviewers(config.reviewers);setMaintainers(config.maintainers);}).catch(()=>{});
   studioPost("glossary-load").then((r)=>setGlossary(loadGlossary((r as {glossary:unknown}).glossary))).catch(()=>{});
   studioPost("language-status",{lang}).then((r)=>setReadiness(r as typeof readiness)).catch(()=>{});
 },[lang]);

 const priorityGroups=(labelsConfig as {priority:string[]}).priority;
 const filtered=useMemo(()=>{
   let result=rows.filter(row=>{
     if(scope==="interface" ? row.kind!=="ui" : row.kind==="ui"||row.slug!==scope) return false;
     if(status!=="all"&&row.status!==status) return false;
     const hay=`${row.key} ${row.location??""} ${row.english} ${row.entry?.text??""}`.toLocaleLowerCase();
     return !search||hay.includes(search.toLocaleLowerCase());
   });
   if(priority){
     const rank=(row:Row)=>{const prefix=row.key.startsWith("ui:")?row.key.slice(3).split(".")[0]:"";const i=priorityGroups.indexOf(prefix);return i<0?priorityGroups.length:i};
     result=[...result].sort((a,b)=>rank(a)-rank(b)||a.key.localeCompare(b.key));
   }
   return result;
 },[rows,scope,status,search,priority,priorityGroups]);

 const candidates=filtered.filter(row=>row.status==="missing"||row.status==="stale");
 const canReview=Boolean(handle&&reviewers[lang]?.includes(handle));

 async function reload(){setRows((await studioPost("translation-rows",{lang}) as {rows:Row[]}).rows);}
 async function save(row:Row,mode:"edited"|"reviewed"){
   setError("");
   try{await studioPost("translation-save",{lang,key:row.key,english:row.english,text:draft[row.key]??row.entry?.text??"",edited:mode==="edited",reviewed:mode==="reviewed"});await reload();}
   catch(e){setError((e as Error).message);}
 }
 async function batch(rowsToRun= candidates){
   if(!rowsToRun.length){setProgress("No missing or stale rows match.");return;}
   setError("");setFailures([]);setProgress(`0/${rowsToRun.length}`);
   const result=await runTranslationBatch(rowsToRun,
     async text=>String((await studioPost("translate",{lang,text}) as {text:string}).text),
     async (row,text)=>{await studioPost("translation-save",{lang,key:row.key,english:row.english,text,machine:true});},
     (done,total)=>setProgress(`${done}/${total}`));
   setFailures(result.failed);
   if(result.stopped){setError(`${result.stopped==="auth"?"Authentication":"Rate limit"} stopped the batch after ${result.completed.length} saved strings.`);}
   else setProgress(result.completed.length===rowsToRun.length?`Complete: ${rowsToRun.length}/${rowsToRun.length}`:`${result.completed.length}/${rowsToRun.length} completed; ${result.failed.length} failed`);
   await reload();
 }
 async function retranslate(row:Row){await batch([row]);}
 async function reviewShown(){
   if(!canReview){setError(`${handle||"(unset handle)"} is not listed as a reviewer for ${lang}.`);return;}
   setError("");
   try {
     for(const row of filtered) {
       await studioPost("translation-save",{lang,key:row.key,english:row.english,text:draft[row.key]??row.entry?.text??"",reviewed:true});
     }
     await reload();
   } catch(e) {
     setError((e as Error).message);
   }
 }

 async function saveGlossary(){
   try{await studioPost("glossary-save",{glossary});const loaded=await studioPost("glossary-load") as {glossary:unknown};setGlossary(loadGlossary(loaded.glossary));setError("");}
   catch(e){setError((e as Error).message);}
 }
 async function setReady(enabled:boolean){
   setError("");
   try{
     const result=await studioPost("language-ready",{lang,enabled,reason:overrideReason}) as {ok:boolean;reasons?:string[]};
     if(!result.ok){setError((result.reasons ?? ["Readiness change blocked."]).join(" "));return;}
     const status=await studioPost("language-status",{lang}) as typeof readiness;
     setReadiness(status);
   }catch(e){setError((e as Error).message);}
 }
 function pageRows(page:string){
   if(page==="404") return rows.filter(r=>r.key==="ui:notfound.title"||r.key==="ui:notfound.body"||r.key==="ui:notfound.action");
   if(page==="privacy") return rows.filter(r=>r.key==="ui:footer.privacy"||r.key==="ui:privacy.title"||r.key==="ui:privacy.p1"||r.key==="ui:privacy.p2"||r.key==="ui:privacy.p3");
   if(page==="guides index") return rows.filter(r=>r.kind==="ui" && (r.key.includes("guides.")||r.key==="ui:guide.all"));
   if(page==="home") return rows.filter(r=>r.kind==="ui" && (r.key.startsWith("ui:hero.")||r.key.startsWith("ui:ticket.")||r.key.startsWith("ui:six.")||r.key==="ui:guides.heading"||r.key==="ui:guides.readMore"||r.key.startsWith("ui:lang.")));
   return rows.filter(r=>r.slug===page);
 }
 function jumpTo(key:string){
   const row=rows.find(r=>r.key===key);
   setScope(row?.kind==="ui"?"interface":row?.slug ?? "interface");
   setStatus("all");setTab("rows");
   setTimeout(()=>document.querySelector(`[data-row-key="${CSS.escape(key)}"]`)?.scrollIntoView({block:"center"}),50);
 }
 function exportCsv(){
   const scopeRows=scope==="interface"?rows.filter(r=>r.kind==="ui"):rows.filter(r=>r.slug===scope);
   const csvRows:CsvRow[]=scopeRows.map(r=>({key:r.key,english:r.english,translation:r.entry?.text??"",status:r.status,notes:r.entry?.needsReview?"Needs native-speaker review.":""}));
   const blob=new Blob(["\uFEFF"+writeTranslationCsv(csvRows)],{type:"text/csv;charset=utf-8"});
   const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`${scope}-${lang}.csv`;a.click();URL.revokeObjectURL(url);
 }
 async function importCsv(file:File){
   setCsvMessage("");
   try{
     const imported=parseTranslationCsv(await file.text());
     const scopeKeys=new Set((scope==="interface"?rows.filter(r=>r.kind==="ui"):rows.filter(r=>r.slug===scope)).map(r=>r.key));
     const allowed=rows.filter(r=>scopeKeys.has(r.key));
     const byKey=new Map(allowed.map(r=>[r.key,r]));
     let rejected=0;
     for(const row of imported){
       const target=byKey.get(row.key);
       if(!target||target.english!==row.english){rejected+=1;continue;}
       const reviewed=Boolean(handle&&reviewers[lang]?.includes(handle));
       await studioPost("translation-save",{lang,key:target.key,english:target.english,text:row.translation,edited:!reviewed,reviewed});
     }
     await reload();
     setCsvMessage(`Imported ${imported.length-rejected} row(s); rejected ${rejected}.`);
   }catch(e){setCsvMessage(`Import rejected: ${(e as Error).message}`);}
 }
 const isMaintainer=maintainers.includes(handle);
 const coveragePages=["home","guides index","privacy","404",...guides.map(g=>g.slug)];

 return (<><h1>Translate</h1>
 {error&&<p role="alert">{error}</p>}
 <div className="studio-panel">
  <label>Scope <select value={scope} onChange={e=>setScope(e.target.value)}><option value="interface">Interface text (whole site)</option>{guides.map(g=><option key={g.slug} value={g.slug}>{g.title}</option>)}</select></label>
  <label>Language <select value={lang} onChange={e=>setLang(e.target.value as typeof lang)}>{languages.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
  <label>Status <select value={status} onChange={e=>setStatus(e.target.value)}>{["all","missing","stale","machine","edited","reviewed"].map(v=><option key={v} value={v}>{v}</option>)}</select></label>
  <label><input type="checkbox" checked={priority} onChange={e=>setPriority(e.target.checked)} /> Priority first</label>
  <label>Search <input value={search} onChange={e=>setSearch(e.target.value)} /></label>
  <button disabled={!candidates.length} onClick={()=>{if(window.confirm(`Translate ${candidates.length} strings with Sunbird?`))void batch();}}>Translate with Sunbird</button>
  {progress&&<p aria-live="polite">{progress}</p>}
 </div>
 <nav aria-label="Translate sections" style={{display:"flex",gap:"8px",margin:"12px 0"}}>
  {(["rows","glossary","coverage","readiness"] as const).map(name=><button key={name} aria-current={tab===name?"page":undefined} onClick={()=>setTab(name)}>{name==="rows"?"Strings":name==="glossary"?"Glossary":name==="coverage"?"Page coverage":"Readiness"}</button>)}
 </nav>
 <div className="studio-panel">
  <button onClick={exportCsv}>Export CSV</button>
  <label>Import CSV <input type="file" accept=".csv,text/csv" onChange={e=>{const file=e.currentTarget.files?.[0];if(file)void importCsv(file);}} /></label>
  {csvMessage&&<p role="status">{csvMessage}</p>}
 </div>
 {tab==="glossary"&&<section className="studio-panel" aria-labelledby="glossary-heading">
  <h2 id="glossary-heading">Glossary</h2>
  {Object.entries(glossary).map(([term,targets])=><div key={term}><strong>{term}</strong>{(["lug","nyn","ach"] as const).map(language=><label key={language}>{language}<input value={targets[language]} onChange={e=>setGlossary({...glossary,[term]:{...targets,[language]:e.target.value}})} /></label>)}</div>)}
  <button onClick={()=>void saveGlossary()}>Save glossary</button>
 </section>}
 {tab==="coverage"&&<section className="studio-panel" aria-labelledby="coverage-heading">
  <h2 id="coverage-heading">Page coverage</h2>
  {coveragePages.map(page=>{const items=pageRows(page);const coverage=calculateCoverage(items);const total=items.length;const percent=(count:number)=>coveragePercent(count,total);return <article key={page}><h3>{page}</h3><p>Translated fresh: {percent(coverage.translated)}% · Edited: {percent(coverage.edited)}% · Reviewed: {percent(coverage.reviewed)}%</p>{coverage.missingOrStale.map(row=><button key={row.key} onClick={()=>jumpTo(row.key)}>{row.key}: {row.status}</button>)}</article>;})}
 </section>}
 {tab==="readiness"&&<section className="studio-panel" aria-labelledby="readiness-heading">
  <h2 id="readiness-heading">Language readiness</h2>
  {readiness?<><p>Required: {readiness.total}; reviewed: {Object.keys(readiness.statusCounts).length?readiness.statusCounts.reviewed:0}; missing/stale: {(readiness.statusCounts.missing??0)+(readiness.statusCounts.stale??0)}</p><p>Interface {readiness.uiReviewed}/{readiness.uiTotal} · Verified guides {readiness.guideReviewed}/{readiness.guideTotal}</p><p>{readiness.ready?"Everything required is reviewed.":"Readiness is blocked. Missing or stale required strings must be reviewed."}</p></>:<p>Loading readiness…</p>}
  {isMaintainer?<><label><input type="checkbox" checked={Boolean(readiness?.currentReady)} disabled={readiness?.ready===false} onChange={e=>void setReady(e.target.checked)} /> Mark ready</label>{readiness?.ready===false&&<><label>Override reason<textarea value={overrideReason} onChange={e=>setOverrideReason(e.target.value)} /></label><button onClick={()=>void setReady(true)}>Override and mark ready</button></>}</>:<p>Only configured maintainers can change language readiness.</p>}
 </section>}
 {tab==="rows"&&<div className="studio-panel" style={{overflowX:"auto"}}>
  <p>{canReview?"Reviewer permission: enabled.":`Mark reviewed unavailable: ${handle||"(unset handle)"} is not listed as a reviewer for ${lang}.`}</p>
  <button disabled={!canReview||!filtered.length} onClick={()=>void reviewShown()}>Mark all shown as reviewed</button>
  {failures.length>0&&<div role="alert"><strong>Failed strings</strong>{failures.map(f=><p key={f.key}>{f.key}: {f.reason}</p>)}<button onClick={()=>void batch(rows.filter(r=>failures.some(f=>f.key===r.key)))}>Retry failed</button></div>}
  <table><thead><tr><th>Where it appears</th><th>English</th><th>Translation (editable)</th><th>Status</th><th>Actions</th></tr></thead><tbody>
  {filtered.map(row=>{
   const text=draft[row.key]??row.entry?.text??"";
   const problems=text ? translationProblems(row.english,text) : [];
   const where=keyLabel(row.key);
   const fallbackLocation=where.rest?`${where.label} — ${where.rest}`:where.label;
   const glossaryProblems=glossaryWarnings(row.english,text,lang,glossary);
   return <tr key={row.key} data-row-key={row.key}><td>{row.location || fallbackLocation}<br/><small style={{color:"#666",userSelect:"all"}}>{row.key}</small></td>
    <td><Highlight text={row.english} glossary={glossary}/></td>
    <td><textarea aria-label={`Translation for ${row.key}`} value={text} onChange={e=>setDraft({...draft,[row.key]:e.target.value})}/>{[...glossaryProblems,...problems].length>0&&<small role="alert">{[...glossaryProblems,...problems].join(" ")}</small>}</td>
    <td>{row.status}</td>
    <td><button onClick={()=>void save(row,"edited")}>Save edit</button><button onClick={()=>void save(row,"reviewed")} disabled={!canReview}>Mark reviewed</button><button onClick={()=>void retranslate(row)}>Retranslate</button></td></tr>;
  })}</tbody></table>
 </div>}</>);
}

