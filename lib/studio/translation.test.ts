import { describe,it,expect } from "vitest";
import { readableKey,translationProblems,filterAndOrderRows,onHumanEdit,onReview,canReview,runTranslationBatch } from "./translation";
import { loadGlossary, glossaryWarnings } from "./glossary";

describe("Studio translation labels",()=>{
 it("uses dictionary section labels and readable remainder",()=>{
  expect(readableKey("nav.guides",{"nav":"Navigation"})).toBe("Navigation — guides");
 });

 describe("Studio translate rows",()=>{
  it("filters searches and prioritizes",()=>{
   const rows=[
    {key:"ui:hero.title",english:"Title",status:"machine" as const},
    {key:"ui:nav.guides",english:"Guides",status:"missing" as const},
   ];
   expect(filterAndOrderRows(rows,{status:"missing",priority:true,priorityGroups:["nav","hero"]}).map(r=>r.key)).toEqual(["ui:nav.guides"]);
   expect(filterAndOrderRows(rows,{search:"title",priority:true,priorityGroups:["nav","hero"]}).map(r=>r.key)).toEqual(["ui:hero.title"]);
  });
  it("records human edit and review permissions",()=>{
   expect(onHumanEdit("dez-data","2026-12-21").status).toBe("edited");
   expect(canReview("dez-data","lug",{lug:["dez-data"]}).ok).toBe(true);
   expect(canReview("other","lug",{lug:["dez-data"]}).ok).toBe(false);
   expect(onReview("dez-data","lug","2026-12-21",{lug:["dez-data"]}).status).toBe("reviewed");
  });
  it("runs save-per-string batches and stops auth/rate limits",async()=>{
   const saved:string[]=[];
   const result=await runTranslationBatch([{key:"a",english:"A"}],async()=> "L",async row=>{saved.push(row.key)},()=>{});
   expect(saved).toEqual(["a"]);expect(result.completed).toEqual(["a"]);
   const stopped=await runTranslationBatch([{key:"a",english:"A"},{key:"b",english:"B"}],async()=>{throw Object.assign(new Error("auth"),{code:"auth"})},async()=>{},()=>{});
   expect(stopped.stopped).toBe("auth");
   const limited=await runTranslationBatch([{key:"a",english:"A"}],async()=>{throw Object.assign(new Error("limited"),{code:"rate_limit"})},async()=>{},()=>{});
   expect(limited.stopped).toBe("rate_limit");
  });
  it("lists protection failures and permits retry",async()=>{
   let attempts=0;
   const result=await runTranslationBatch([{key:"p",english:"Ask NIRA"}],async()=>{attempts++;return "Saba"},async()=>{throw new Error("Missing protected term NIRA.")},()=>{});
   expect(result.failed[0].reason).toContain("NIRA");
   const retry=await runTranslationBatch(result.failed.map(f=>({key:f.key,english:"Ask NIRA"})),async()=> "Saba NIRA",async()=>{},()=>{});
   expect(retry.completed).toEqual(["p"]);expect(attempts).toBe(1);
  });
 });
 it("detects missing placeholders and protected terms",()=>{
  expect(translationProblems("Ask in {language} for NIRA","Saba")).toEqual(["Missing placeholder {language}.","Missing protected term NIRA."]);
 });
});

describe("Studio glossary",()=>{
 it("loads and validates targets",()=>{
  const glossary=loadGlossary(process.cwd(), JSON.stringify({guide:{lug:"",nyn:"",ach:""}}));
  expect(glossary.guide.lug).toBe("");
 });
 it("warns instead of blocking a filled preferred term",()=>{
  const glossary=loadGlossary(process.cwd(), JSON.stringify({guide:{lug:"Omulimu",nyn:"",ach:""}}));
  expect(glossaryWarnings("Guide page","Olupapula",glossary,"lug")).toHaveLength(1);
 });
});
