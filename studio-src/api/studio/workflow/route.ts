import { NextRequest, NextResponse } from "next/server";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { atomicWrite } from "@/lib/studio/files";
import { importPayload } from "@/lib/studio/import";
import { canPromote, takeDown } from "@/lib/studio/promote";
import { sameOriginPost, studioAccessEnabled } from "@/lib/studio/access";
import { gitStatus, diffStat, createContentBranch, commitContent, pushBranch, pullRequestUrl, logContent, revertOnBranch } from "@/lib/studio/git";
import { translateText } from "@/lib/sunbird/translate";
import { sourceHash } from "@/lib/translation/hash";

type DraftSection = { items:string[]; sources:Array<{type:string;url:string;label?:string;accessed?:string}>; conflicts?:string[]; notes?:string };
type GuideFile = {
  draft:{sections:Record<string,DraftSection>; collectedOn?:string|null};
  sections:Record<string,{status?:string;items?:string[];sources?:DraftSection["sources"];lastVerified?:string|null;verifiedBy?:string|null;reviewDueDate?:string|null}>;
  updatedOn:string;
};

function guard(request: NextRequest): NextResponse | null {
  const host = request.headers.get("host");
  if (!studioAccessEnabled(host ?? undefined)) return new NextResponse(null, { status: 404 });
  if (!sameOriginPost(request.headers.get("origin"), host, request.method)) return new NextResponse(null, { status: 403 });
  const cookie = request.cookies.get("studio-session")?.value;
  const token = request.headers.get("x-studio-token");
  if (!cookie || !token || cookie !== token) return new NextResponse(null, { status: 403 });
  return null;
}

function guidePath(root: string, slug: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error("Invalid slug.");
  return join(root, "content", "guides", `${slug}.json`);
}

export async function POST(request: NextRequest) {
  const denied = guard(request);
  if (denied) return denied;
  const body = await request.json() as Record<string, unknown>;
  const action = body.action;
  const root = process.cwd();
  try {
    if (action === "import-check") {
      const text = String(body.text ?? "");
      return NextResponse.json(importPayload(text));
    }
    if (action === "import-apply") {
      const text = String(body.text ?? "");
      const imported = importPayload(text);
      if (!imported.ok) return NextResponse.json(imported, { status: 400 });
      for (const source of (imported.guides ?? []) as Array<Record<string, unknown>>) {
        const slug = String(source.slug);
        const path = guidePath(root, slug);
        if (!existsSync(path)) {
          const draft = source.draft as Record<string, unknown>;
          const guide = {
            slug, listed: false, updatedOn: new Date().toISOString().slice(0, 10),
            kind: source.kind, title: source.title, agency: source.agency, category: source.category,
            summary: source.summary, readMinutes: source.readMinutes,
            sections: Object.fromEntries(["bring","fees","where","time","rejection"].map((key) => [key, { status:"unverified", items:[], sources:[], lastVerified:null, verifiedBy:null, reviewDueDate:null }])),
            draft,
          };
          atomicWrite(root, `content/guides/${slug}.json`, JSON.stringify(guide, null, 2) + "\n");
        }
      }
      return NextResponse.json({ ok:true, imported:(imported.guides ?? []).length, warnings:imported.warnings });
    }
    if (action === "save-draft") {
      const slug = String(body.slug);
      const path = guidePath(root, slug);
      const guide = JSON.parse(readFileSync(path, "utf8")) as GuideFile;
      guide.draft = body.draft as GuideFile["draft"];
      guide.updatedOn = new Date().toISOString().slice(0, 10);
      atomicWrite(root, `content/guides/${slug}.json`, JSON.stringify(guide, null, 2) + "\n");
      return NextResponse.json({ ok:true });
    }
    if (action === "promote") {
      const slug = String(body.slug);
      const sectionKey = String(body.section);
      if (!["bring","fees","where","time","rejection"].includes(sectionKey)) throw new Error("Invalid section.");
      const handle = process.env.STUDIO_GITHUB_HANDLE ?? "";
      const verifiers = JSON.parse(readFileSync(join(root, "content", "VERIFIERS.json"), "utf8")).verifiers as string[];
      const domains = JSON.parse(readFileSync(join(root, "content", "config", "official-domains.json"), "utf8"));
      const allowed = (domains.domains ?? domains) as string[];
      const guide = JSON.parse(readFileSync(guidePath(root, slug), "utf8")) as GuideFile;
      const section = guide.draft.sections[sectionKey];
      const suppliedDue = String(body.reviewDueDate ?? "");
      const defaultDue = new Date();
      defaultDue.setDate(defaultDue.getDate()+90);
      const reviewDueDate = suppliedDue || defaultDue.toISOString().slice(0,10);
      const reasons = canPromote(section, (body.checked as string[] ?? []), handle, verifiers, allowed, new Date(), reviewDueDate);
      if (reasons.length) return NextResponse.json({ ok:false, reasons }, { status:403 });
      guide.sections[sectionKey] = {
        status:"verified", items:[...section.items], sources:section.sources,
        lastVerified:new Date().toISOString().slice(0,10), verifiedBy:handle,
        reviewDueDate,
      };
      guide.draft.sections[sectionKey] = { items:[], sources:[], conflicts:[], notes:"" };
      guide.updatedOn = new Date().toISOString().slice(0, 10);
      atomicWrite(root, `content/guides/${slug}.json`, JSON.stringify(guide, null, 2) + "\n");
      return NextResponse.json({ ok:true });
    }
    if (action === "takedown") {
      const slug = String(body.slug);
      const sectionKey = String(body.section);
      const reason = String(body.reason ?? "");
      const handle = process.env.STUDIO_GITHUB_HANDLE ?? "";
      const verifiers = JSON.parse(readFileSync(join(root, "content", "VERIFIERS.json"), "utf8")).verifiers as string[];
      if (!verifiers.includes(handle)) return NextResponse.json({ ok:false, reasons:["Configured handle is not a verifier."] }, { status:403 });
      if (!reason.trim()) return NextResponse.json({ ok:false, reasons:["A takedown reason is required."] }, { status:400 });
      const guide = JSON.parse(readFileSync(guidePath(root, slug), "utf8")) as GuideFile;
      const live = guide.sections[sectionKey];
      const down = takeDown(live.items ?? [], reason);
      guide.sections[sectionKey] = down.live;
      guide.draft.sections[sectionKey] = { items:down.draftItems, sources:live.sources ?? [], conflicts:[`Takedown: ${reason}`], notes:down.notes };
      atomicWrite(root, `content/guides/${slug}.json`, JSON.stringify(guide, null, 2) + "\n");
      return NextResponse.json({ ok:true });
    }
    if (action === "git-status") return NextResponse.json({ status:gitStatus(root), diff:diffStat(root) });
    if (action === "publish") {
      const slug = String(body.slug);
      const date = new Date().toISOString().slice(0, 10);
      const branch = createContentBranch(root, slug, date);
      commitContent(root, String(body.message), Boolean(body.confirmOutside));
      pushBranch(root, branch);
      return NextResponse.json({ ok:true, branch, pullRequest:pullRequestUrl(root, branch) });
    }
    if (action === "history") return NextResponse.json({ log:logContent(root) });
    if (action === "revert") {
      const slug = String(body.slug);
      const date = new Date().toISOString().slice(0, 10);
      const branch = revertOnBranch(root, String(body.commit), slug, date);
      return NextResponse.json({ ok:true, branch });
    }
    if (action === "checklist") {
      const commands = [["run","validate:guides"],["run","validate:translations"],["run","verify:permissions","--","--base","origin/main","--author",process.env.STUDIO_GITHUB_HANDLE ?? ""],["run","build:kb"],["run","build"]];
      const results = commands.map((args) => {
        try { execFileSync("npm.cmd", args, { cwd:root, encoding:"utf8", stdio:["ignore","pipe","pipe"] }); return { command:args.join(" "), ok:true }; }
        catch (error) { return { command:args.join(" "), ok:false, error:String(error).slice(0,500) }; }
      });
      return NextResponse.json({ results });
    }
    if (action === "translate") {
      const lang = String(body.lang);
      if (!["lug","nyn","ach"].includes(lang)) throw new Error("Invalid language.");
      const text = await translateText({ text:String(body.text), target:lang as "lug"|"nyn"|"ach" });
      return NextResponse.json({ text });
    }
    if (action === "translation-save") {
      const lang = String(body.lang);
      const slug = String(body.slug);
      const key = String(body.key);
      const english = String(body.english);
      if (!["lug","nyn","ach"].includes(lang) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !key) throw new Error("Invalid translation target.");
      const relative = `content/translations/${lang}/guides/${slug}.json`;
      const path = join(root, relative);
      const data = existsSync(path) ? JSON.parse(readFileSync(path,"utf8")) as Record<string,unknown> : {};
      data[key] = {
        text:String(body.text),
        sourceHash:sourceHash(english),
        status:body.reviewed ? "reviewed":"machine",
        needsReview:!Boolean(body.reviewed),
        translatedOn:new Date().toISOString().slice(0,10),
        ...(body.reviewed ? { reviewedBy:String(body.handle ?? process.env.STUDIO_GITHUB_HANDLE ?? "") } : {}),
      };
      atomicWrite(root, relative, JSON.stringify(data,null,2)+"\n");
      return NextResponse.json({ ok:true });
    }
    return NextResponse.json({ error:"Unknown action." }, { status:400 });
  } catch (error) {
    return NextResponse.json({ error:(error as Error).message }, { status:400 });
  }
}
