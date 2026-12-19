"use client";

import { ChangeEvent, useState } from "react";
import { studioPost } from "../studio-client";

export default function ImportPage() {
  const [text,setText] = useState("");
  const [result,setResult] = useState<Record<string, unknown> | null>(null);
  const [error,setError] = useState("");
  const [decisions,setDecisions]=useState<Record<string,string>>({});
  const [metadataApproved,setMetadataApproved]=useState<Record<string,boolean>>({});
  async function check() {
    setError("");
    try { setResult(await studioPost("import-check",{text})); } catch (e) { setError((e as Error).message); }
  }
  async function apply() {
    setError("");
    try { setResult(await studioPost("import-apply",{text,decisions,metadataApproved})); } catch (e) { setError((e as Error).message); }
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
    {Array.isArray((result as {existing?:unknown[]}|null)?.existing) && <div className="studio-panel"><h2>Existing guides</h2>
      {((result as {existing:Array<{slug:string;exists:boolean;sections?:Record<string,{equal:boolean}>;metadata?:Record<string,{current:unknown;incoming:unknown}>}>}).existing).map((guide)=><section key={guide.slug}>
        <h3>{guide.slug}</h3>{!guide.exists ? <p>New guide — apply creates it unlisted.</p> : <>
          {Object.entries(guide.sections ?? {}).map(([section,diff])=><div key={section}><strong>{section}</strong> {diff.equal ? "unchanged" : <>
            <select aria-label={`${guide.slug} ${section} action`} value={decisions[`${guide.slug}:${section}`] ?? "skip"} onChange={(e)=>setDecisions({...decisions,[`${guide.slug}:${section}`]:e.target.value})}><option value="skip">Skip</option><option value="replace">Replace</option><option value="merge">Merge</option></select>
          </>}</div>)}
          {Object.entries(guide.metadata ?? {}).map(([key,value])=><label key={key}><input type="checkbox" checked={Boolean(metadataApproved[`${guide.slug}:${key}`])} onChange={(e)=>setMetadataApproved({...metadataApproved,[`${guide.slug}:${key}`]:e.target.checked})}/> Approve {key}: {String(value.incoming)}</label>)}
        </>}
      </section>)}
    </div>}
  </>;
}
