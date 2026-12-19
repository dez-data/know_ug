import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export default function Dashboard() {
  const root = process.cwd();
  type GuideSummary = { slug:string; title:string; listed:boolean; sections:Record<string,{status?:string}> };
  const guides: GuideSummary[] = readdirSync(join(root,"content","guides")).filter((f)=>f.endsWith(".json")).map((f)=>JSON.parse(readFileSync(join(root,"content","guides",f),"utf8")) as GuideSummary);
  const handle = process.env.STUDIO_GITHUB_HANDLE ?? "";
  const verifiers = JSON.parse(readFileSync(join(root,"content","VERIFIERS.json"),"utf8")).verifiers as string[];
  return <>
    <h1>Studio dashboard</h1>
    <p>Role: {verifiers.includes(handle) ? "Verifier" : "Contributor"} ({handle || "handle unset"})</p>
    <table className="studio-table"><thead><tr><th>Guide</th><th>Bring</th><th>Fees</th><th>Where</th><th>Time</th><th>Rejection</th><th>Listing</th></tr></thead>
    <tbody>{guides.map((g)=><tr key={g.slug}><td><a href={`/studio/guides/${g.slug}`}>{g.title}</a></td>{["bring","fees","where","time","rejection"].map((s)=><td key={s}>{g.sections?.[s]?.status ?? "unverified"}</td>)}<td>{g.listed ? "listed" : "unlisted"}</td></tr>)}</tbody></table>
  </>;
}
