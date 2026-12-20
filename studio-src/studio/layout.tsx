import "./studio.css";
import { headers } from "next/headers";
import { studioAccessEnabled } from "@/lib/studio/access";
import { notFound } from "next/navigation";
import { readdirSync } from "node:fs";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import StudioChrome from "./StudioChrome";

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
    const verifiedSections=Object.values(liveSections).filter((section)=>section.status==="verified").length;
    const translations=Object.fromEntries(["lug","nyn","ach"].map((lang)=>{
      let entries:Record<string,{status?:string}>={};
      const path=join(root,"content","translations",lang,"guides",`${slug}.json`);
      if(existsSync(path)) { try { entries=JSON.parse(readFileSync(path,"utf8")); } catch {} }
      const values=Object.values(entries);
      return [lang,{fresh:values.filter((entry)=>entry.status==="fresh").length,machine:values.filter((entry)=>entry.status==="machine").length,edited:values.filter((entry)=>entry.status==="edited").length,reviewed:values.filter((entry)=>entry.status==="reviewed").length,missing:0,stale:values.filter((entry)=>entry.status==="stale").length}];
    }));
    return [slug,{draftItemCount:draftItems.length,verifiedSections,translations}];
  }));
  let checksLast:string|null=null;
  try { checksLast=JSON.parse(readFileSync(join(root,".studio","checks-last.json"),"utf8")).checkedAt ?? null; } catch {}
  return <html lang="en">
    <head><title>know_uganda Studio</title></head>
    <body>
      <div className="studio-shell">
        <StudioChrome guides={guides} workflow={workflow} checksLast={checksLast} />
        <main className="studio-main">{children}</main>
      </div>
    </body>
  </html>;
}
