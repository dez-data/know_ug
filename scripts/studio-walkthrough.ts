import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { importPayload } from "@/lib/studio/import";
import { promoteSection, takeDown } from "@/lib/studio/promote";

const repo=process.cwd();
const temp=mkdtempSync(join(tmpdir(),"know-uganda-studio-"));
const clone=join(temp,"repo");
execFileSync("git",["clone","--local",repo,clone],{stdio:"pipe"});
const examplePath=join(repo,"content","import-example","guides.example.json");
const imported=importPayload(readFileSync(examplePath,"utf8"));
if(!imported.ok||!imported.guides?.length) throw new Error("Example import failed.");
const source=(imported.guides[0] as Record<string,unknown>);
const slug=String(source.slug);
const draft=(source.draft as {sections:Record<string,{items:string[];sources:Array<{label:string;url:string;type:string;accessed:string}>;conflicts:string[];notes:string}>});
draft.sections.bring.items=["Bring one document for the walkthrough"];
draft.sections.bring.sources=[{label:"Walkthrough official source",url:"https://www.nira.go.ug/walkthrough",type:"official",accessed:"2026-12-20"}];
const guide={
  slug,listed:false,updatedOn:"2026-12-20",kind:source.kind,title:source.title,agency:source.agency,category:source.category,
  summary:source.summary,readMinutes:source.readMinutes,
  sections:Object.fromEntries(["bring","fees","where","time","rejection"].map((key)=>[key,{status:"unverified",items:[],sources:[],lastVerified:null,verifiedBy:null,reviewDueDate:null}])),
  draft,
};
writeFileSync(join(clone,"content","guides",`${slug}.json`),JSON.stringify(guide,null,2)+"\n");
execFileSync("git",["checkout","-b",`content/${slug}-2026-12-20`],{cwd:clone,stdio:"pipe"});
const promoted=promoteSection(draft.sections.bring,"walkthrough-verifier","2026-12-20","2027-03-20");
guide.sections.bring=promoted.live as typeof guide.sections.bring;
guide.draft.sections.bring=promoted.draft as typeof guide.draft.sections.bring;
writeFileSync(join(clone,"content","guides",`${slug}.json`),JSON.stringify(guide,null,2)+"\n");
const translationsDir=join(clone,"content","translations","lug","guides");
writeFileSync(join(translationsDir,`${slug}.json`),JSON.stringify({title:{text:"Mock Luganda title",sourceHash:"mock",status:"reviewed",needsReview:false,translatedOn:"2026-12-20",reviewedBy:"walkthrough-reviewer"}},null,2)+"\n");
execFileSync("git",["add","content"],{cwd:clone,stdio:"pipe"});
execFileSync("git",["commit","-m","Studio walkthrough"],{cwd:clone,stdio:"pipe"});
const down=takeDown(["Bring one document for the walkthrough"],"Walkthrough takedown");
if(down.live.status!=="unverified") throw new Error("Takedown failed.");
execFileSync("git",["checkout","-b",`takedown/${slug}-2026-12-20`],{cwd:clone,stdio:"pipe"});
execFileSync("git",["revert","--no-edit","HEAD"],{cwd:clone,stdio:"pipe"});
console.log(`Studio walkthrough passed in temporary clone ${clone}; no push performed.`);
rmSync(temp,{recursive:true,force:true});
