import { readFileSync } from "node:fs";
import { join } from "node:path";
import { notFound } from "next/navigation";
import GuideEditorClient from "./GuideEditorClient";

export default async function GuideEditor({ params }: { params: Promise<{ slug: string }> }) {
  const {slug}=await params;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) notFound();
  let guide:string;
  try {
    guide=readFileSync(join(process.cwd(),"content","guides",`${slug}.json`),"utf8");
  } catch { notFound(); }
  return <GuideEditorClient slug={slug} initialGuide={JSON.stringify(JSON.parse(guide!),null,2)} />;
}
