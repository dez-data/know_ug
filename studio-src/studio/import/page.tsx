"use client";

import { ChangeEvent, useState } from "react";
import { studioPost } from "../studio-client";

export default function ImportPage() {
  const [text,setText] = useState("");
  const [result,setResult] = useState<Record<string, unknown> | null>(null);
  const [error,setError] = useState("");
  async function check() {
    setError("");
    try { setResult(await studioPost("import-check",{text})); } catch (e) { setError((e as Error).message); }
  }
  async function apply() {
    setError("");
    try { setResult(await studioPost("import-apply",{text})); } catch (e) { setError((e as Error).message); }
  }
  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) setText(await file.text());
  }
  return <><h1>Import guides</h1>
    <div className="studio-panel"><label htmlFor="import-file">Upload JSON</label><input id="import-file" type="file" accept=".json,application/json" onChange={upload} />
      <label htmlFor="import">Paste import JSON</label><textarea id="import" value={text} onChange={(e)=>setText(e.target.value)} />
      <button className="primary" onClick={check}>Check import</button> <button onClick={apply}>Apply new guides</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {result && <div className="studio-panel"><h2>Schema check and warnings</h2><pre>{JSON.stringify(result,null,2)}</pre></div>}
  </>;
}
