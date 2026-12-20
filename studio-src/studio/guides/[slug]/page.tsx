import { readFileSync, readdirSync } from "node:fs";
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
  const parsed=JSON.parse(guide!) as {sections:unknown;draft:{collectedOn:string|null;sections:Record<string,{items:string[];sources:Array<{label:string;url:string;type:"official"|"secondary";accessed:string}>;conflicts:string[];notes:string}>};title:string;agency:string;category:string;summary:string;readMinutes:number;kind?:string;listed:boolean};
  const slugs=readdirSync(join(process.cwd(),"content","guides")).filter((file)=>file.endsWith(".json")).map((file)=>file.slice(0,-5)).sort();
  const verifiers=JSON.parse(readFileSync(join(process.cwd(),"content","VERIFIERS.json"),"utf8")) as {verifiers:string[]} | string[];
  const handles=Array.isArray(verifiers)?verifiers:verifiers.verifiers;
  const isVerifier=handles.includes(process.env.STUDIO_GITHUB_HANDLE ?? "");
  const kind: "process" | "general" = parsed.kind === "general" ? "general" : "process";
  return <GuideEditorClient slug={slug} guides={slugs} isVerifier={isVerifier} live={parsed.sections} draft={parsed.draft} metadata={{title:parsed.title,agency:parsed.agency,category:parsed.category,summary:parsed.summary,readMinutes:parsed.readMinutes,kind,listed:parsed.listed}} />;
}
