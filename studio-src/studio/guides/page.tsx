import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import GuidesClient from "./GuidesClient";
import { getChange, listChanges } from "@/lib/studio/changes";
import { renderDiff } from "@/lib/studio/diff";

export default function GuidesPage() {
  const root = process.cwd();
  const guides = readdirSync(join(root, "content/guides")).filter((file) => file.endsWith(".json")).map((file) =>
    JSON.parse(readFileSync(join(root, "content/guides", file), "utf8")) as { slug:string; title:string; listed:boolean; kind?:string; sections:Record<string,{status:string}> }
  ).sort((a, b) => a.title.localeCompare(b.title));
  let changes: Array<{id:string;kind:string}> = [];
  const diffs: Record<string, Array<{title:string;lines:string[]}>> = {};
  try {
    const guideChanges=listChanges(root).filter((change)=>change.group==="guide");
    changes=guideChanges.map((change)=>({id:change.id,kind:change.kind}));
    for (const change of guideChanges) {
      try {
        const detail=getChange(root,change.id);
        diffs[change.id]=renderDiff(change.id,detail.before,detail.after);
      } catch {}
    }
  } catch {}
  return <GuidesClient guides={guides} changes={changes} diffs={diffs} />;
}
