"use client";

import { useState } from "react";
import { studioPost } from "../studio-client";

export default function PublishPage() {
  const [slug,setSlug]=useState("apply-national-id");
  const [message,setMessage]=useState("Update guide content");
  const [result,setResult]=useState<Record<string, unknown>|null>(null);
  const [error,setError]=useState("");
  async function checklist() { setError(""); try { setResult(await studioPost("checklist")); } catch(e){setError((e as Error).message);} }
  async function publish() { setError(""); try { setResult(await studioPost("publish",{slug,message})); } catch(e){setError((e as Error).message);} }
  return <><h1>Publish</h1>{error&&<p role="alert">{error}</p>}
    <div className="studio-panel"><button onClick={checklist}>Run automatic checklist</button><button onClick={async()=>setResult(await studioPost("git-status"))}>Git status and diff</button></div>
    <label>Guide slug <input value={slug} onChange={(e)=>setSlug(e.target.value)} /></label>
    <label>Commit message <textarea value={message} onChange={(e)=>setMessage(e.target.value)} /></label>
    <button className="primary" onClick={publish}>Create branch and push</button>
    {result?.pullRequest && <p><a href={String(result.pullRequest)}>Open pull request</a></p>}
    {result&&<pre>{JSON.stringify(result,null,2)}</pre>}
  </>;
}
