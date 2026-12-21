import "./studio.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { studioAccessEnabled } from "@/lib/studio/access";
import { notFound } from "next/navigation";
import { readdirSync } from "node:fs";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import StudioChrome from "./StudioChrome";
import { listChanges } from "@/lib/studio/changes";

export const metadata: Metadata = {
  title: "Know Uganda Studio",
};

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const h = await headers();
  const host = h.get("host");
  if (!studioAccessEnabled(host ?? undefined)) notFound();
  const root=process.cwd();
  const guideFiles=readdirSync(join(root,"content","guides")).filter((file)=>file.endsWith(".json"));
  const guides=guideFiles.map((file)=>file.slice(0,-5)).sort();
  const workflow=Object.fromEntries(guideFiles.map((file)=>{
    const slug=file.slice(0,-5);
    let data: Record<string, unknown> = {};
    try { data=JSON.parse(readFileSync(join(root,"content","guides",file),"utf8")); } catch {}
    const draftSections=((data.draft as {sections?:Record<string,{items?:string[]}>}|undefined)?.sections ?? {});
    const liveSections=((data.sections as Record<string,{status?:string}>|undefined) ?? {});
    const draftItems=Object.values(draftSections).flatMap((section)=>section.items ?? []);
    let checkedCount=0;
    try {
      const checks=JSON.parse(readFileSync(join(root,".studio","checks.json"),"utf8")) as Record<string,{text:string;checked:boolean}>;
      for (const [section,draft] of Object.entries(draftSections)) for (const item of draft.items ?? []) {
        if (checks[`${section}:${item}`]?.text===item && checks[`${section}:${item}`]?.checked) checkedCount++;
      }
    } catch {}
    const verifiedSections=Object.values(liveSections).filter((section)=>section.status==="verified").length;
    const translations=Object.fromEntries(["lug","nyn","ach"].map((lang)=>{
      let entries:Record<string,{status?:string}>={};
      const path=join(root,"content","translations",lang,"guides",`${slug}.json`);
      if(existsSync(path)) { try { entries=JSON.parse(readFileSync(path,"utf8")); } catch {} }
      const values=Object.values(entries);
      return [lang,{fresh:values.filter((entry)=>entry.status==="fresh").length,machine:values.filter((entry)=>entry.status==="machine").length,edited:values.filter((entry)=>entry.status==="edited").length,reviewed:values.filter((entry)=>entry.status==="reviewed").length,missing:0,stale:values.filter((entry)=>entry.status==="stale").length}];
    }));
    return [slug,{draftItemCount:draftItems.length,checkedCount,verifiedSections,translations}];
  }));
  let checksLast:string|null=null;
  try { checksLast=JSON.parse(readFileSync(join(root,".studio","checks-last.json"),"utf8")).checkedAt ?? null; } catch {}
  let changedGuideSlugs:string[]=[];
  try { changedGuideSlugs=listChanges(root).filter((change)=>change.group==="guide").map((change)=>change.id.replace(/^guide:/,"")); } catch {}
  const workflowWithReview=Object.fromEntries(Object.entries(workflow).map(([slug,state])=>{
    let reviewCount=0;
    for (const lang of ["lug","nyn","ach"]) {
      const path=join(root,"content","translations",lang,"guides",`${slug}.json`);
      if (!existsSync(path)) continue;
      try {
        const entries=JSON.parse(readFileSync(path,"utf8")) as Record<string,{status?:string}>;
        reviewCount += Object.values(entries).filter((entry)=>entry.status==="machine"||entry.status==="edited").length;
      } catch {}
    }
    const base=state as {draftItemCount:number;checkedCount:number;verifiedSections:number;translations:Record<string,{fresh:number;machine:number;edited:number;reviewed:number;missing:number;stale:number}>};
    return [slug,{...base,reviewCount,publish:changedGuideSlugs.includes(slug)?"Changed and not published":"Not changed"}];
  })) as Record<string,{draftItemCount:number;checkedCount:number;verifiedSections:number;reviewCount:number;publish:string;translations:Record<string,{fresh:number;machine:number;edited:number;reviewed:number;missing:number;stale:number}>}>;
  return <html lang="en">
    <body>
      <div className="studio-shell">
        <StudioChrome guides={guides} workflow={workflowWithReview} checksLast={checksLast} />
        <main className="studio-main">{children}</main>
      </div>
    </body>
  </html>;
}
