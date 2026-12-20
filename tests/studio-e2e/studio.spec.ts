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

test("guide creation, editing, import rejection, discard and step-bar links", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/studio/guides");
  await page.getByRole("button",{name:"Add new guide"}).click();
  await page.getByLabel("Title").fill("E2E Fixture Guide");
  await page.getByLabel("Agency").fill("E2E Agency");
  await page.getByLabel("Category").fill("E2E");
  await page.getByLabel("Summary").fill("A fixture guide.");
  await page.getByRole("button",{name:"Create guide"}).click();
  await expect(page).toHaveURL(/\/studio\/guides\/e2e-fixture-guide/,{timeout:15_000});
  await page.goto("/studio/guides");
  await expect(page.getByRole("link",{name:"E2E Fixture Guide"}).locator("..")).toContainText("New");
  await expect(page.getByRole("link",{name:"E2E Fixture Guide"}).locator("..")).toContainText("Unlisted");

  await page.goto("/studio/guides/e2e-fixture-guide?guide=e2e-fixture-guide");
  await expect(page.getByRole("navigation",{name:"Guide workflow"})).toBeVisible();
  await page.getByText("Metadata and listing",{exact:true}).click();
  await page.getByLabel("Title").fill("E2E Fixture Guide edited");
  await page.getByRole("button",{name:"Save draft"}).click();
  await page.goto("/studio/guides/test-guide?guide=test-guide");
  await expect(page.getByRole("combobox",{name:"Guide"})).toBeVisible();
  await page.getByText("Metadata and listing",{exact:true}).click();
  await page.getByLabel("Title").fill("Test guide edited");
  await page.getByRole("button",{name:"Save draft"}).click();
  await page.goto("/studio/guides");
  await expect(page.getByRole("link",{name:"Test guide edited"}).locator("..")).toContainText("Edited");
  await page.goto("/studio/guides/test-guide?guide=test-guide");
  page.once("dialog",(dialog)=>dialog.accept());
  await page.getByRole("button",{name:"Discard my changes to this guide"}).click();
  await expect(page).toHaveURL(/\/studio\/guides(?:$|\?)/,{timeout:15_000});
  await page.goto("/studio/guides/test-guide?guide=test-guide");
  await expect(page.getByRole("heading",{name:"Guide editor: test-guide"})).toBeVisible();
  await page.goto("/studio/guides/e2e-fixture-guide?guide=e2e-fixture-guide");
  await page.getByText("Import draft into this guide").click();
  await page.getByLabel("Paste JSON").fill(JSON.stringify({schemaVersion:1,guides:[{slug:"wrong-slug",kind:"process",title:"Wrong",agency:"A",category:"C",summary:"S",readMinutes:1,draft:{collectedOn:"2026-12-20",sections:Object.fromEntries(["bring","fees","where","time","rejection"].map((key)=>[key,{items:[],sources:[],conflicts:[],notes:""}]))}}]}));
  await page.getByRole("button",{name:"Check import for this guide"}).click();
  await expect(page.locator("p[role=alert]")).toContainText("does not match");

  await page.goto("/studio/guides");
  await expect(page.getByRole("link",{name:"E2E Fixture Guide edited"})).toBeVisible();
  await page.goto("/studio/guides/e2e-fixture-guide?guide=e2e-fixture-guide");
  page.once("dialog", (dialog)=>dialog.accept());
  await page.getByRole("button",{name:"Discard my changes to this guide"}).click();
  await expect(page).toHaveURL(/\/studio\/guides(?:$|\?)/,{timeout:15_000});
  await expect(page.getByRole("link",{name:"E2E Fixture Guide edited"})).toHaveCount(0);

  for (const [index,path] of [["0","/studio/guides/test-guide"],["1","/studio/translate"],["2","/studio/review"],["3","/studio/test"],["4","/studio/publish"]] as const) {
    await page.goto("/studio/guides/test-guide?guide=test-guide");
    await page.getByRole("navigation",{name:"Guide workflow"}).getByRole("link",{name:"Open"}).nth(Number(index)).click();
    await expect(page).toHaveURL(new RegExp(`${path.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}\\?guide=test-guide`));
  }
  await expect(page.getByRole("combobox",{name:/Selected guide/})).toBeVisible();
});

test("Studio guides, editor and workflow shell have no serious axe violations", async ({ page }) => {
  await page.goto("/studio/guides");
  let results=await new AxeBuilder({page}).analyze();
  expect(results.violations.filter((violation)=>violation.impact==="critical"||violation.impact==="serious")).toEqual([]);
  await page.goto("/studio/guides/test-guide?guide=test-guide");
  results=await new AxeBuilder({page}).analyze();
  expect(results.violations.filter((violation)=>violation.impact==="critical"||violation.impact==="serious")).toEqual([]);
});
