"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

function subscribeToLocation(callback:()=>void) {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}

function selectedGuide() {
  return typeof window==="undefined" ? "" : new URLSearchParams(window.location.search).get("guide") ?? "";
}

function serverSelectedGuide() { return ""; }

type WorkflowInfo={draftItemCount:number;checkedCount:number;verifiedSections:number;reviewCount:number;publish:string;translations:Record<string,{fresh:number;machine:number;edited:number;reviewed:number;missing:number;stale:number}>};
export default function StudioChrome({ guides,workflow={},checksLast }: { guides:string[];workflow?:Record<string,WorkflowInfo>;checksLast?:string|null }) {
  const guide=useSyncExternalStore(subscribeToLocation,selectedGuide,serverSelectedGuide);
  function preserve(path:string) { return guide ? `${path}${path.includes("?")?"&":"?"}guide=${encodeURIComponent(guide)}` : path; }
  function switchGuide(next:string) {
    const url=new URL(window.location.href);
    if (next) url.searchParams.set("guide",next); else url.searchParams.delete("guide");
    window.location.href=url.toString();
  }
  const state=guide ? workflow[guide] : undefined;
  const editState=!state ? "Not started" : state.verifiedSections===5 ? "Verified" : state.draftItemCount>0 && state.checkedCount===state.draftItemCount ? "All draft items checked" : state.draftItemCount>0 ? "Draft in progress" : "Not started";
  const translationSummary=state ? Object.entries(state.translations).map(([lang,counts])=>`${lang==="lug"?"Luganda":lang==="nyn"?"Runyankole":"Acholi"}: ${counts.reviewed} reviewed`).join("; ") : "missing";
  return <>
    <header><strong>know_uganda Studio</strong>
      <nav aria-label="Studio">
        <Link href={preserve("/studio")}>Dashboard</Link><Link href={preserve("/studio/guides")}>Guides</Link>
        <Link href={preserve("/studio/translate")}>Translate</Link><Link href={preserve("/studio/review")}>Review queue</Link>
        <Link href={preserve("/studio/test")}>Test</Link><Link href={preserve("/studio/publish")}>Publish</Link><Link href={preserve("/studio/history")}>History</Link>
      </nav>
      {guide && <label>Selected guide <select value={guide} onChange={(e)=>switchGuide(e.target.value)}>{guides.map((slug)=><option key={slug} value={slug}>{slug}</option>)}</select></label>}
    </header>
    {guide && <nav className="studio-step-bar" aria-label="Guide workflow">
      <span>1 Edit: {editState} <Link href={preserve(`/studio/guides/${guide}`)}>Open</Link></span>
      <span>2 Translate: {translationSummary} <Link href={preserve("/studio/translate")}>Open</Link></span>
      <span>3 Review: {state?.reviewCount ?? 0} wait <Link href={preserve("/studio/review")}>Open</Link></span>
      <span>4 Preview and checks: {checksLast ? `last check ${checksLast}` : "no recent check"} <Link href={preserve("/studio/test")}>Open</Link></span>
      <span>5 Publish: {state?.publish ?? "Not changed"} <Link href={preserve("/studio/publish")}>Open</Link></span>
    </nav>}
  </>;
}
