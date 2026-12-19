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
  const parsed=JSON.parse(guide!) as {sections:unknown;draft:{collectedOn:string|null;sections:Record<string,{items:string[];sources:Array<{label:string;url:string;type:"official"|"secondary";accessed:string}>;conflicts:string[];notes:string}>};title:string;agency:string;category:string;summary:string;readMinutes:number;listed:boolean};
  return <GuideEditorClient slug={slug} live={parsed.sections} draft={parsed.draft} metadata={{title:parsed.title,agency:parsed.agency,category:parsed.category,summary:parsed.summary,readMinutes:parsed.readMinutes,listed:parsed.listed}} />;
}
