"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { studioPost } from "../studio-client";
import { isValidGuideSlug, slugifyTitle } from "../../../lib/studio/slug";

type Guide = { slug:string; title:string; listed:boolean; kind?:string; sections:Record<string,{status:string}> };

export default function GuidesClient({ guides, changes=[], diffs={} }: { guides: Guide[]; changes?:Array<{id:string;kind:string}>; diffs?:Record<string,Array<{title:string;lines:string[]}>> }) {
  const router=useRouter();
  const [query,setQuery]=useState("");
  const [showNew,setShowNew]=useState(false);
  const [error,setError]=useState("");
  const [title,setTitle]=useState("");
  const [slug,setSlug]=useState("");
  const [slugEdited,setSlugEdited]=useState(false);
  const [agency,setAgency]=useState("");
  const [category,setCategory]=useState("");
  const [summary,setSummary]=useState("");
  const [kind,setKind]=useState("process");
  const [readMinutes,setReadMinutes]=useState(1);
  const visible=useMemo(()=>guides.filter((guide)=>`${guide.title} ${guide.slug}`.toLowerCase().includes(query.toLowerCase())).sort((a,b)=>a.title.localeCompare(b.title)),[guides,query]);
  async function addGuide() {
    setError("");
    if (!isValidGuideSlug(slug)) return setError("Slug must be kebab-case.");
    if (guides.some((guide)=>guide.slug===slug)) return setError("A guide with this slug already exists.");
    try {
      await studioPost("new-guide",{title,slug,agency,category,summary,kind,readMinutes});
      router.push(`/studio/guides/${slug}?guide=${slug}`);
    } catch (e) { setError((e as Error).message); }
  }
  return <><h1>Guides</h1><p>Search and open any guide, including guides that are not listed on the site. A guide slug is its ID in the web address.</p>
    <label htmlFor="guide-search">Search guides</label><input id="guide-search" type="search" value={query} onChange={(e)=>setQuery(e.target.value)} />
    <button onClick={()=>setShowNew(!showNew)}>Add new guide</button>
    {showNew && <section className="studio-panel"><h2>New guide</h2>{error&&<p role="alert">{error}</p>}
      <label>Title<input value={title} onChange={(e)=>{setTitle(e.target.value);if(!slugEdited)setSlug(slugifyTitle(e.target.value));}} /></label>
      <label>Slug<input value={slug} onChange={(e)=>{setSlugEdited(true);setSlug(e.target.value)}} /></label>
      <label>Agency<input value={agency} onChange={(e)=>setAgency(e.target.value)} /></label>
      <label>Category<input value={category} onChange={(e)=>setCategory(e.target.value)} /></label>
      <label>Summary<textarea value={summary} onChange={(e)=>setSummary(e.target.value)} /></label>
      <label>Kind<select value={kind} onChange={(e)=>setKind(e.target.value)}><option value="process">process</option><option value="general">general</option></select></label>
      <label>Read minutes<input type="number" min="1" value={readMinutes} onChange={(e)=>setReadMinutes(Number(e.target.value))}/></label>
      <button className="primary" onClick={addGuide}>Create guide</button>
    </section>}
    <ul>{visible.map((guide)=>{const statuses=Object.values(guide.sections).map((section)=>section.status);const guideStatus=statuses.every((status)=>status==="verified")?"verified":statuses.some((status)=>status==="verified")?"partly verified":"unverified";const change=changes.find((item)=>item.id===`guide:${guide.slug}`);return <li key={guide.slug}><a href={`/studio/guides/${guide.slug}?guide=${guide.slug}`}>{guide.title}</a>{change&&<strong> {change.kind}</strong>}<br /><small>{guide.slug}</small><span> — {guideStatus}; {guide.listed?"Listed":"Unlisted"}</span>{change&&diffs[`guide:${guide.slug}`]?.length>0&&<details><summary>Readable changes</summary>{diffs[`guide:${guide.slug}`].map((section)=><section key={section.title}><strong>{section.title}</strong><ul>{section.lines.map((line)=><li key={line}>{line}</li>)}</ul></section>)}</details>}</li>;})}</ul>
  </>;
}
