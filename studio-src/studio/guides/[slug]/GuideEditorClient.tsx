"use client";

import { useState } from "react";
import { studioPost } from "../../studio-client";

export default function GuideEditorClient({slug,initialGuide}:{slug:string;initialGuide:string}) {
  const [guideText,setGuideText]=useState(initialGuide);
  const [error,setError]=useState("");
  const [section,setSection]=useState("bring");
  const [reason,setReason]=useState("");
  const [reviewDue,setReviewDue]=useState("");
  async function saveDraft() {
    setError("");
    try { const guide=JSON.parse(guideText) as {draft:unknown}; await studioPost("save-draft",{slug,draft:guide.draft}); }
    catch(e){setError((e as Error).message);}
  }
  async function promote() {
    setError("");
    try {
      const guide=JSON.parse(guideText) as {draft:{sections:Record<string,{items:string[]}>}};
      await studioPost("promote",{slug,section,checked:guide.draft.sections[section].items,reviewDueDate:reviewDue});
    } catch(e){setError((e as Error).message);}
  }
  async function takeDown() {
    setError("");
    try { await studioPost("takedown",{slug,section,reason}); } catch(e){setError((e as Error).message);}
  }
  return <><h1>Guide editor: {slug}</h1>{error&&<p role="alert">{error}</p>}
    <div className="studio-columns"><section className="studio-panel"><h2>Live content</h2><p>Read-only. Edit drafts separately.</p></section>
      <section className="studio-panel"><h2>Draft JSON</h2><textarea value={guideText} onChange={(e)=>setGuideText(e.target.value)} /></section></div>
    <label>Section <select value={section} onChange={(e)=>setSection(e.target.value)}>{["bring","fees","where","time","rejection"].map((key)=><option key={key}>{key}</option>)}</select></label>
    <p>Promotion requires every draft item to be checked. The configured handle must be a verifier.</p>
    <label>Review due date <input type="date" value={reviewDue} onChange={(e)=>setReviewDue(e.target.value)} /></label>
    <button onClick={saveDraft}>Save draft</button> <button className="primary" onClick={promote}>Verify and promote</button>
    <label htmlFor="reason">Takedown reason</label><textarea id="reason" value={reason} onChange={(e)=>setReason(e.target.value)} />
    <button onClick={takeDown}>Take down</button>
  </>;
}
