import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const path of ["/studio","/studio/guides","/studio/guides/test-guide","/studio/translate","/studio/review","/studio/test","/studio/publish","/studio/history"]) {
  test(`${path} loads`,async({page})=>{
    await page.goto(path);
    await expect(page.locator("body")).not.toContainText("We can’t find that page.");
  });
}

test("Studio dashboard has no serious axe violations",async({page})=>{
  await page.goto("/studio");
  const results=await new AxeBuilder({page}).analyze();
  expect(results.violations.filter((violation)=>violation.impact==="critical"||violation.impact==="serious")).toEqual([]);
});
