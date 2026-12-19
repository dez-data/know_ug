import { readFileSync } from "node:fs";
import { join } from "node:path";
import { notFound } from "next/navigation";

export default function GuideEditor({ params }: { params: Promise<{ slug: string }> }) {
  return <GuideEditorInner params={params} />;
}

async function GuideEditorInner({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const path = join(process.cwd(),"content","guides",`${slug}.json`);
  let guide: { title:string; draft:unknown };
  try { guide=JSON.parse(readFileSync(path,"utf8")) as { title:string; draft:unknown }; } catch { notFound(); }
  const handle=process.env.STUDIO_GITHUB_HANDLE ?? "";
  const verifiers=JSON.parse(readFileSync(join(process.cwd(),"content","VERIFIERS.json"),"utf8")).verifiers as string[];
  const canVerify=verifiers.includes(handle);
  return <><h1>{guide.title}</h1><div className="studio-columns"><section className="studio-panel"><h2>Live content</h2><p>Read-only verified items.</p></section><section className="studio-panel"><h2>Draft</h2><textarea defaultValue={JSON.stringify(guide.draft,null,2)} /></section></div>
  <button disabled={!canVerify} title={!canVerify?"Configured handle is not a verifier.":""}>Verify and promote</button>
  <button disabled={!canVerify} title={!canVerify?"Configured handle is not a verifier.":""}>Take down</button></>;
}
