"use client";

import { useState } from "react";
import { studioPost } from "../studio-client";

export default function HistoryPage() {
  const [log,setLog]=useState("");
  const [commit,setCommit]=useState("");
  const [slug,setSlug]=useState("apply-national-id");
  const [error,setError]=useState("");
  async function load() { setError(""); try { const result=await studioPost("history"); setLog(String(result.log)); } catch(e){setError((e as Error).message);} }
  async function revert() { setError(""); try { await studioPost("revert",{commit,slug}); } catch(e){setError((e as Error).message);} }
  return <><h1>History</h1>{error&&<p role="alert">{error}</p>}<button onClick={load}>Load git log for content/</button><pre>{log}</pre>
    <label>Commit <input value={commit} onChange={(e)=>setCommit(e.target.value)} /></label><label>Guide slug <input value={slug} onChange={(e)=>setSlug(e.target.value)} /></label><button onClick={revert}>Revert this change</button>
  </>;
}
