import { describe,it,expect } from "vitest";
import { readableKey,translationProblems } from "./translation";

describe("Studio translation labels",()=>{
 it("uses dictionary section labels and readable remainder",()=>{
  expect(readableKey("nav.guides",{"nav":"Navigation"})).toBe("Navigation — guides");
 });
 it("detects missing placeholders and protected terms",()=>{
  expect(translationProblems("Ask in {language} for NIRA","Saba")).toEqual(["Missing placeholder {language}.","Missing protected term NIRA."]);
 });
});
