import { describe,it,expect } from "vitest";
import { readableKey,translationProblems } from "./translation";
import { loadGlossary, glossaryWarnings } from "./glossary";

describe("Studio translation labels",()=>{
 it("uses dictionary section labels and readable remainder",()=>{
  expect(readableKey("nav.guides",{"nav":"Navigation"})).toBe("Navigation — guides");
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
