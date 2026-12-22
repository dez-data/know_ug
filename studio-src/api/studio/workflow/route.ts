import { NextRequest, NextResponse } from "next/server";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { atomicWrite } from "@/lib/studio/files";
import { importPayload } from "@/lib/studio/import";
import { canPromote, takeDown } from "@/lib/studio/promote";
import { sameOriginPost, studioAccessEnabled } from "@/lib/studio/access";
import { gitStatus, diffStat, createContentBranch, commitContent, pushBranch, pullRequestUrl, logContent, revertOnBranch } from "@/lib/studio/git";
import { translateText, SunbirdTranslateError } from "@/lib/sunbird/translate";
import { sourceHash } from "@/lib/translation/hash";
import { translationProblems } from "@/lib/studio/translation";
import { getProtectionFailures } from "@/lib/translation/protect";
import { setCheck, readChecks } from "@/lib/studio/checks";
import { isValidGuideSlug } from "@/lib/studio/slug";
import { discardChange, getChange, listChanges } from "@/lib/studio/changes";
import { renderDiff, renderPullRequestBody } from "@/lib/studio/diff";
import { clearTranslationFileCache, findTarget, getExistingEntry, loadTranslationTargets, saveTranslationEntry } from "@/scripts/translation-data";
import { loadGlossary } from "@/lib/glossary";

type DraftSection = { items:string[]; sources:Array<{type:string;url:string;label?:string;accessed?:string}>; conflicts?:string[]; notes?:string };
type GuideFile = {
  draft:{sections:Record<string,DraftSection>; collectedOn?:string|null};
  sections:Record<string,{status?:string;items?:string[];sources?:DraftSection["sources"];lastVerified?:string|null;verifiedBy?:string|null;reviewDueDate?:string|null}>;
  updatedOn:string;
  listed?:boolean;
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
    if (action === "studio-config") {
      const reviewers=JSON.parse(readFileSync(join(root,"content","REVIEWERS.json"),"utf8")) as Record<string,string[]>;
      const governance=JSON.parse(readFileSync(join(root,"content","config","governance.json"),"utf8")) as {maintainers:string[]};
      return NextResponse.json({handle:process.env.STUDIO_GITHUB_HANDLE ?? "",reviewers,maintainers:governance.maintainers});
    }
    if (action === "glossary-load") {
      const glossary=loadGlossary(JSON.parse(readFileSync(join(root,"content","translations","glossary.json"),"utf8")));
      return NextResponse.json({glossary});
    }
    if (action === "glossary-save") {
      const glossary=loadGlossary(body.glossary);
      atomicWrite(root,"content/translations/glossary.json",JSON.stringify(glossary,null,2)+"\n");
      return NextResponse.json({ok:true});
    }
    if (action === "guides-list") {
      const dir=join(root,"content","guides");
      const guides=readdirSync(dir).filter((file)=>file.endsWith(".json")).map((file)=>{
        const guide=JSON.parse(readFileSync(join(dir,file),"utf8")) as {slug:string;title:string;listed?:boolean};
        return {slug:guide.slug,title:guide.title,listed:Boolean(guide.listed)};
      }).filter((guide)=>guide.listed).sort((a,b)=>a.title.localeCompare(b.title));
      return NextResponse.json({guides});
    }
    if (action === "changes-list") return NextResponse.json({ changes:listChanges(root) });
    if (action === "change-get") {
      const change=getChange(root,String(body.itemId));
      return NextResponse.json({ change, diff:renderDiff(change.id,change.before,change.after), pullRequestBody:renderPullRequestBody(change.id,change.before,change.after) });
    }
    if (action === "new-guide") {
      const slug = String(body.slug);
      if (!isValidGuideSlug(slug)) throw new Error("Slug must be kebab-case.");
      if (existsSync(guidePath(root, slug))) throw new Error("A guide with this slug already exists.");
      const today = new Date().toISOString().slice(0, 10);
      const emptySection = () => ({ status:"unverified", items:[], sources:[], lastVerified:null, verifiedBy:null, reviewDueDate:null });
      const emptyDraft = () => ({ items:[], sources:[], conflicts:[], notes:"" });
      const guide = {
        slug, title:String(body.title), agency:String(body.agency), category:String(body.category), summary:String(body.summary),
        kind:["process","general"].includes(String(body.kind)) ? body.kind : "process", readMinutes:Number(body.readMinutes),
        listed:false, updatedOn:today,
        sections:Object.fromEntries(["bring","fees","where","time","rejection"].map((key)=>[key,emptySection()])),
        draft:{ collectedOn:today, sections:Object.fromEntries(["bring","fees","where","time","rejection"].map((key)=>[key,emptyDraft()])) },
      };
      atomicWrite(root, `content/guides/${slug}.json`, JSON.stringify(guide,null,2)+"\n");
      return NextResponse.json({ok:true,slug});
    }
    if (action === "discard-change") {
      const itemId = body.itemId ? String(body.itemId) : `guide:${String(body.slug)}`;
      discardChange(root, itemId);
      return NextResponse.json({ok:true});
    }
    if (action === "checks-load") return NextResponse.json({ checks:readChecks(root) });
    if (action === "set-check") {
      const section=String(body.section);
      const text=String(body.text);
      setCheck(root, `${section}:${text}`, text, Boolean(body.checked));
      return NextResponse.json({ok:true});
    }
    if (action === "import-check") {
      const text = String(body.text ?? "");
      const imported = importPayload(text);
      if (!imported.ok) return NextResponse.json(imported);
      const guides = (imported.guides ?? []) as Array<Record<string, unknown>>;
      const existing = guides.map((incoming) => {
        const slug = String(incoming.slug);
        const path = guidePath(root, slug);
        if (!existsSync(path)) return { slug, exists:false };
        const current = JSON.parse(readFileSync(path,"utf8")) as Record<string, unknown> & {draft:{sections:Record<string,unknown>}};
        const incomingDraft = (incoming.draft as {sections:Record<string,unknown>}).sections;
        const sections = Object.fromEntries(Object.entries(incomingDraft).map(([key,value]) => [key,{
          equal:JSON.stringify(current.draft?.sections?.[key] ?? null) === JSON.stringify(value),
          current:current.draft?.sections?.[key] ?? null,
          incoming:value,
        }]));
        const metadataKeys=["title","agency","category","summary","readMinutes","kind"];
        return { slug, exists:true, sections, metadata:Object.fromEntries(metadataKeys.map((key)=>[key,{current:current[key],incoming:incoming[key]}])), warnings:imported.warnings };
      });
      return NextResponse.json({...imported, existing});
    }
    if (action === "import-this-guide") {
      const targetSlug = String(body.slug);
      const text = String(body.text ?? "");
      const imported = importPayload(text);
      if (!imported.ok) return NextResponse.json(imported);
      const guides = (imported.guides ?? []) as Array<Record<string, unknown>>;
      if (guides.length !== 1 || String(guides[0]?.slug) !== targetSlug) {
        return NextResponse.json({ ok:false, reasons:[`Import slug ${guides.map((guide)=>String(guide.slug)).join(", ") || "(missing)"} does not match this guide (${targetSlug}).`] }, { status:400 });
      }
      return NextResponse.json(imported);
    }
    if (action === "import-this-guide-apply") {
      const targetSlug = String(body.slug);
      const text = String(body.text ?? "");
      const imported = importPayload(text);
      if (!imported.ok) return NextResponse.json(imported, { status:400 });
      const guides = (imported.guides ?? []) as Array<Record<string, unknown>>;
      if (guides.length !== 1 || String(guides[0]?.slug) !== targetSlug) {
        return NextResponse.json({ ok:false, reasons:[`Import slug ${guides.map((guide)=>String(guide.slug)).join(", ") || "(missing)"} does not match this guide (${targetSlug}).`] }, { status:400 });
      }
      const path = guidePath(root,targetSlug);
      if (!existsSync(path)) return NextResponse.json({ok:false,reasons:["This guide does not exist."]},{status:404});
      const guide = JSON.parse(readFileSync(path,"utf8")) as GuideFile;
      guide.draft = (guides[0].draft as GuideFile["draft"]);
      guide.updatedOn = new Date().toISOString().slice(0,10);
      atomicWrite(root, `content/guides/${targetSlug}.json`, JSON.stringify(guide,null,2)+"\n");
      return NextResponse.json({ok:true});
    }
    if (action === "import-apply") {
      const text = String(body.text ?? "");
      const decisions = (body.decisions ?? {}) as Record<string,string>;
      const metadataApproved = (body.metadataApproved ?? {}) as Record<string,boolean>;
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
        } else {
          const guide = JSON.parse(readFileSync(path,"utf8")) as Record<string, unknown> & {draft:{sections:Record<string,DraftSection>;collectedOn?:string|null};updatedOn:string};
          const incomingSections=(source.draft as {sections:Record<string,unknown>}).sections;
          for (const [key,incomingSection] of Object.entries(incomingSections)) {
            const decision=decisions[`${slug}:${key}`] ?? "skip";
            if (decision === "replace") guide.draft.sections[key]=incomingSection as DraftSection;
            if (decision === "merge") {
              const current=guide.draft.sections[key] as DraftSection;
              const incoming=incomingSection as DraftSection;
              guide.draft.sections[key]={
                ...current,
                items:[...new Set([...current.items,...incoming.items])],
                sources:[...current.sources,...incoming.sources],
                conflicts:[...new Set([...(current.conflicts ?? []),...(incoming.conflicts ?? [])])],
              };
            }
          }
          for (const key of ["title","agency","category","summary","readMinutes","kind"]) {
            if (metadataApproved[`${slug}:${key}`]) (guide as Record<string,unknown>)[key]=source[key];
          }
          guide.updatedOn=new Date().toISOString().slice(0,10);
          atomicWrite(root, `content/guides/${slug}.json`, JSON.stringify(guide,null,2)+"\n");
        }
      }
      return NextResponse.json({ ok:true, imported:(imported.guides ?? []).length, warnings:imported.warnings });
    }
    if (action === "save-draft") {
      const slug = String(body.slug);
      const path = guidePath(root, slug);
      const guide = JSON.parse(readFileSync(path, "utf8")) as GuideFile;
      const metadata = body.metadata as Record<string, unknown> | undefined;
      if (metadata && metadata.listed === true && guide.listed !== true) {
        const handle=process.env.STUDIO_GITHUB_HANDLE ?? "";
        const verifiers=JSON.parse(readFileSync(join(root,"content","VERIFIERS.json"),"utf8")).verifiers as string[];
        if (!verifiers.includes(handle)) throw new Error("Only verifiers may list a guide.");
      }
      guide.draft = body.draft as GuideFile["draft"];
      if (metadata && typeof metadata==="object") Object.assign(guide, metadata);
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
      try {
        const text = await translateText({ text:String(body.text), target:lang as "lug"|"nyn"|"ach" });
        return NextResponse.json({ text });
      } catch(error) {
        if(error instanceof SunbirdTranslateError) return NextResponse.json({error:error.message,code:error.code},{status:error.code==="auth"?401:error.code==="rate_limit"?429:400});
        throw error;
      }
    }
    if (action === "translation-save") {
      const lang = String(body.lang);
      const key = String(body.key);
      const english = String(body.english);
      if (!["lug","nyn","ach"].includes(lang) || !key) throw new Error("Invalid translation target.");
      const problems=getProtectionFailures(english,String(body.text));
      if(problems.length===0) problems.push(...translationProblems(english,String(body.text)));
      if ((body.edited || body.reviewed) && problems.length) throw new Error(problems.join(" "));
      if(body.machine && problems.length) return NextResponse.json({error:problems.join(" ")},{status:400});
      if (body.reviewed) {
        const handle=String(body.handle ?? process.env.STUDIO_GITHUB_HANDLE ?? "");
        const reviewers=JSON.parse(readFileSync(join(root,"content","REVIEWERS.json"),"utf8")) as Record<string,string[]>;
        if (!reviewers[lang]?.includes(handle)) throw new Error(`Handle ${handle || "(unset)"} is not a reviewer for ${lang}.`);
      }
      const base={
        text:String(body.text),
        sourceHash:sourceHash(english),
        needsReview:true,
        translatedOn:new Date().toISOString().slice(0,10),
      };
      const entry=body.reviewed ? {...base,status:"reviewed" as const,needsReview:false,reviewedBy:String(body.handle ?? process.env.STUDIO_GITHUB_HANDLE ?? ""),reviewedOn:new Date().toISOString().slice(0,10)} :
        body.edited ? {...base,status:"edited" as const,editedBy:String(body.handle ?? process.env.STUDIO_GITHUB_HANDLE ?? ""),editedOn:new Date().toISOString().slice(0,10)} :
        {...base,status:"machine" as const};
      clearTranslationFileCache();
      const target=findTarget(loadTranslationTargets(lang as "lug"|"nyn"|"ach"),key);
      saveTranslationEntry(target,entry);
      return NextResponse.json({ ok:true });
    }
    if (action === "translation-review-group") {
      const lang = String(body.lang);
      const scope = String(body.scope);
      const slug = String(body.slug ?? "");
      if (!["lug","nyn","ach"].includes(lang) || !["ui","guides"].includes(scope)) throw new Error("Invalid review group.");
      const handle = process.env.STUDIO_GITHUB_HANDLE ?? "";
      const reviewers = JSON.parse(readFileSync(join(root,"content","REVIEWERS.json"),"utf8")) as Record<string,string[]>;
      if (!reviewers[lang]?.includes(handle)) throw new Error(`Handle ${handle || "(unset)"} is not a reviewer for ${lang}.`);
      clearTranslationFileCache();
      const targets = loadTranslationTargets(lang as "lug"|"nyn"|"ach").filter((target) =>
        scope === "ui" ? target.kind === "ui" : target.kind !== "ui" && (!slug || target.slug === slug),
      );
      let count = 0;
      for (const target of targets) {
        const entry = getExistingEntry(target);
        if (entry?.status !== "machine" && entry?.status !== "edited") continue;
        saveTranslationEntry(target, { ...entry, status:"reviewed", needsReview:false, reviewedBy:handle, reviewedOn:new Date().toISOString().slice(0,10) });
        count += 1;
      }
      return NextResponse.json({ ok:true, count });
    }
    if (action === "language-status") {
      const lang=String(body.lang);
      if (!["lug","nyn","ach"].includes(lang)) throw new Error("Invalid language.");
      clearTranslationFileCache();
      const targets=loadTranslationTargets(lang as "lug"|"nyn"|"ach");
      let uiReviewed=0,uiTotal=0,guideReviewed=0,guideTotal=0;
      for(const target of targets){
        const entry=getExistingEntry(target);
        const reviewed=entry?.status==="reviewed" && entry.sourceHash===sourceHash(target.english);
        if(target.kind==="ui"){uiTotal+=1;if(reviewed)uiReviewed+=1;}
        else {guideTotal+=1;if(reviewed)guideReviewed+=1;}
      }
      const ready=uiTotal>0&&uiReviewed===uiTotal&&guideReviewed===guideTotal;
      const config=JSON.parse(readFileSync(join(root,"content","config","languages.json"),"utf8")) as Record<string,{translationReady:boolean}>;
      const statusCounts={missing:0,machine:0,edited:0,reviewed:0,stale:0};
      for(const target of targets){const entry=getExistingEntry(target);const status=!entry?"missing":entry.sourceHash!==sourceHash(target.english)?"stale":entry.status;statusCounts[status]+=1;}
      return NextResponse.json({ready,complete:ready,uiReviewed,uiTotal,guideReviewed,guideTotal,statusCounts,total:targets.length,currentReady:Boolean(config[lang]?.translationReady)});
    }
    if (action === "language-ready") {
      const lang=String(body.lang);
      const reason=String(body.reason ?? "").trim();
      if (!["lug","nyn","ach"].includes(lang)) throw new Error("Invalid language.");
      const handle=process.env.STUDIO_GITHUB_HANDLE ?? "";
      const governance=JSON.parse(readFileSync(join(root,"content","config","governance.json"),"utf8")) as {maintainers:string[]};
      if(!governance.maintainers.includes(handle)) return NextResponse.json({ok:false,reasons:["Only configured maintainers can change language readiness."]},{status:403});
      const status=await (async()=>{
        const uiPath=join(root,"content","translations",lang,"ui.json");
        const ui=existsSync(uiPath)?JSON.parse(readFileSync(uiPath,"utf8")) as Record<string,{status?:string}>:{};
        const guideDir=join(root,"content","translations",lang,"guides");
        const files=existsSync(guideDir)?readdirSync(guideDir).filter((f)=>f.endsWith(".json")):[];
        let totals=Object.values(ui).length,reviews=Object.values(ui).filter((entry)=>entry.status==="reviewed").length;
        for(const file of files){const entries=JSON.parse(readFileSync(join(guideDir,file),"utf8")) as Record<string,{status?:string}>;totals+=Object.keys(entries).length;reviews+=Object.values(entries).filter((entry)=>entry.status==="reviewed").length;}
        return totals>0&&reviews===totals;
      })();
      if (!status && !reason) return NextResponse.json({ok:false,reasons:["Language is incomplete. A written override reason is required."]},{status:400});
      const configPath=join(root,"content","config","languages.json");
      const config=JSON.parse(readFileSync(configPath,"utf8")) as Record<string,{translationReady:boolean;override?:{reason:string;date:string;handle:string}}>;
      const enabled=Boolean(body.enabled);
      config[lang]={...config[lang],translationReady:enabled};
      if(!status && reason) config[lang].override={reason,date:new Date().toISOString().slice(0,10),handle};
      if(status) delete config[lang].override;
      atomicWrite(root,"content/config/languages.json",JSON.stringify(config,null,2)+"\n");
      return NextResponse.json({ok:true,overridden:!status});
    }
    if (action === "translation-rows") {
      const lang = String(body.lang);
      if (!["lug","nyn","ach"].includes(lang)) throw new Error("Invalid language.");
      clearTranslationFileCache();
      const rows = loadTranslationTargets(lang as "lug"|"nyn"|"ach").map((target) => {
        const entry = getExistingEntry(target);
        const status=!entry ? "missing" : entry.sourceHash!==sourceHash(target.english) ? "stale" : entry.status;
        let location="";
        if(target.kind==="ui") location="";
        if(target.kind==="guide"||target.kind==="guide-item") {
          const guide=JSON.parse(readFileSync(join(root,"content","guides",`${target.slug}.json`),"utf8")) as {title:string};
          const headings:Record<string,string>={bring:"What to bring",fees:"Fees",where:"Where to go",time:"How long it takes",rejection:"Why applications get turned back"};
          location=target.kind==="guide"?`${guide.title}, ${target.field}`:`${guide.title}, ${headings[target.section] ?? target.section}, item ${target.index+1}`;
        }
        return { key: target.key, english: target.english, kind: target.kind, slug:"slug" in target ? target.slug : undefined, field: "field" in target ? target.field : undefined, section:"section" in target ? target.section : undefined, index:"index" in target ? target.index : undefined, location, status, entry: entry ?? null };
      });
      return NextResponse.json({ rows });
    }
    return NextResponse.json({ error:"Unknown action." }, { status:400 });
  } catch (error) {
    return NextResponse.json({ error:(error as Error).message }, { status:400 });
  }
}
