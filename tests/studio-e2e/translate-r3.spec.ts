import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("Translate R3 glossary, coverage, readiness and CSV", async ({ page }) => {
  await page.goto("/studio/translate?guide=test-guide&lang=lug");
  await page.waitForFunction(() => Boolean(sessionStorage.getItem("studio-token")), undefined, {timeout:15_000});
  await page.getByRole("button",{name:"Glossary"}).click();
  await expect(page.getByRole("heading",{name:"Glossary"})).toBeVisible();
  const glossaryPanel=page.getByRole("region",{name:"Glossary"});
  await expect(glossaryPanel.getByText("guide",{exact:true}).first()).toBeVisible();
  const guideRow=glossaryPanel.getByText("guide",{exact:true}).locator("..");
  await guideRow.getByRole("textbox").first().fill("ekitabo");
  await page.getByRole("button",{name:"Save glossary"}).click();
  await page.getByRole("button",{name:"Strings"}).click();
  await expect(page.getByText(/Glossary WARNING/).first()).toBeVisible();

  await page.getByRole("button",{name:"Page coverage"}).click();
  await expect(page.getByRole("heading",{name:"Page coverage"})).toBeVisible();
  const missing=page.getByRole("button",{name:/ui:/}).first();
  if(await missing.isVisible()){await missing.click();await expect(page.getByRole("table")).toBeVisible();}

  await page.getByRole("button",{name:"Readiness"}).click();
  await expect(page.getByRole("heading",{name:"Language readiness"})).toBeVisible();
  await expect(page.getByText(/blocked|Everything required/i).first()).toBeVisible();
  await page.getByLabel("Override reason").fill("Fixture launch exception");
  await page.getByRole("button",{name:"Override and mark ready"}).click();
  await expect(page.locator("main [role=alert]")).not.toBeVisible();

  await page.getByRole("button",{name:"Strings"}).click();
  const downloadPromise=page.waitForEvent("download");
  await page.getByRole("button",{name:"Export CSV"}).click();
  await downloadPromise;
  await page.locator('input[type="file"]').setInputFiles({
    name:"translations.csv",mimeType:"text/csv",buffer:Buffer.from("key,english,translation,status,notes\nmissing,Hello,,missing,\n"),
  });
  await expect(page.getByText(/Import rejected|Imported|rejected/i)).toBeVisible();
});

test("Translate R3 panels have no serious axe violations", async ({ page }) => {
  await page.goto("/studio/translate?guide=interface&lang=lug");
  for(const name of ["Glossary","Page coverage","Readiness"]){
    await page.getByRole("button",{name}).click();
    const results=await new AxeBuilder({page}).analyze();
    expect(results.violations.filter(v=>v.impact==="critical"||v.impact==="serious")).toEqual([]);
  }
});
