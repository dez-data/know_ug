"use client";

import { useState } from "react";
import { studioPost } from "../studio-client";
import type { ReviewQueueRow } from "@/lib/studio/review-queue";

type Props = { handle:string; rows:ReviewQueueRow[]; reviewerLanguages:string[]; pullRequests:Array<{number:number;title:string;author:string;branch:string;url:string;needsMyReview:boolean;groups:Array<{scope:"guide"|"setting";slug?:string;files:string[]}>;diff:Array<{title:string;lines:string[]}>;checks:Array<{name:string;passed:boolean;output:string}>}>; pullError:string };

export default function ReviewQueueClient(props:Props){
 const [tab,setTab]=useState<"mine"|"contributors">("mine");
 const [error,setError]=useState("");
 async function bulkApprove(row:Extract<ReviewQueueRow,{kind:"translation"}>) {
  setError("");
  if(!props.reviewerLanguages.includes(row.language)){setError(`${props.handle || "(unset handle)"} is not listed as a reviewer for ${row.language}.`);return;}
  try{await studioPost("translation-review-group",{lang:row.language,scope:row.scope==="interface"?"ui":"guides",slug:row.slug??""});}catch(caught){setError(caught instanceof Error?caught.message:"Bulk approval failed.");}
 }
 return <>
  <h1>Review queue</h1>
  <div role="tablist" aria-label="Review queue">
   <button role="tab" aria-selected={tab==="mine"} onClick={()=>setTab("mine")}>My work</button>
   <button role="tab" aria-selected={tab==="contributors"} onClick={()=>setTab("contributors")}>From contributors</button>
  </div>
  {error&&<p role="alert">{error}</p>}
  {tab==="mine"? <section aria-labelledby="my-work-heading">
   <h2 id="my-work-heading">My work</h2>
   {!props.rows.length&&<p>No items are waiting for you.</p>}
   {props.rows.map((row,index)=>{
    if(row.kind==="guide-draft") return <article className="studio-panel" key={`guide-${row.slug}-${row.section}-${index}`}><h3>Draft guide section</h3><p>{row.title}: {row.section} ({row.uncheckedCount} draft items)</p><a href={`/studio/guides/${row.slug}?section=${encodeURIComponent(row.section)}`}>Open guide</a></article>;
    if(row.kind==="translation") return <article className="studio-panel" key={`translation-${row.language}-${row.scope}-${row.slug??"interface"}-${index}`}><h3>{row.scope==="interface"?"Interface":row.slug} · {row.language}</h3><p>{row.count} machine or edited translations</p>{row.englishChanged&&row.beforeAfter.map(change=><p key={change.key}><strong>{change.key}</strong><br/>Before: {change.before}<br/>After: {change.after}</p>)}<button disabled={!props.reviewerLanguages.includes(row.language)} onClick={()=>void bulkApprove(row)}>Bulk approve</button><a href={`/studio/translate?lang=${row.language}&scope=${row.scope==="interface"?"ui":"guides"}${row.slug?`&guide=${row.slug}`:""}`}>Open translations</a></article>;
    return <article className="studio-panel" key={`${row.id}-${index}`}><h3>{row.changeKind} {row.group}: {row.label}</h3><a href={row.group==="guide"?`/studio/guides/${row.id.replace("guide:","")}`:"/studio/publish"}>Open</a></article>;
   })}
  </section>:<section aria-labelledby="contributors-heading">
   <h2 id="contributors-heading">From contributors</h2><p>Approvals happen on GitHub.</p>
   {props.pullError&&<p role="alert">{props.pullError}</p>}
   {!props.pullRequests.length&&!props.pullError&&<p>No open content pull requests.</p>}
   {props.pullRequests.map(pull=><article className="studio-panel" key={pull.number}><h3>#{pull.number} {pull.title}</h3>{pull.needsMyReview&&<p><strong>Needs my review</strong></p>}<p>{pull.author} · {pull.branch}</p>{pull.groups.map(group=><p key={`${group.scope}-${group.slug??"settings"}`}><strong>{group.scope==="guide"?`Guide ${group.slug}`:"Settings"}:</strong> {group.files.join(", ")}</p>)}{pull.diff.map(section=><div key={section.title}><h4>{section.title}</h4>{section.lines.map(line=><p key={line}>{line}</p>)}</div>)}{pull.checks.map(check=><p key={check.name}><strong>{check.name}: {check.passed?"Passed":"Failed"}</strong>{check.output?` — ${check.output}`:""}</p>)}<a href={pull.url} target="_blank" rel="noreferrer">Open on GitHub</a><p>Approvals happen on GitHub.</p></article>)}
  </section>}
 </>;
}
