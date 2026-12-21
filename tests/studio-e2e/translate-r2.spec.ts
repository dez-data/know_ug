import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("Translate R2 scope, language, labels, batch, edit, review", async ({ page }) => {
  await page.goto("/studio/translate?guide=interface&lang=lug");
  await expect(page.getByRole("heading",{name:"Translate"})).toBeVisible();
  await expect(page.getByLabel("Scope")).toHaveValue("interface");
  await expect(page.getByLabel("Language")).toHaveValue("lug");
  await expect(page.getByText("Navigation",{exact:false}).first()).toBeVisible({timeout:15_000});
  await expect(page.getByText("Skip link",{exact:false}).first()).toBeVisible({timeout:15_000});

  await page.getByRole("combobox",{name:"Status",exact:true}).selectOption("missing");
  page.once("dialog",dialog=>dialog.accept());
  await page.getByRole("button",{name:"Translate with Sunbird"}).click();
  await expect(page.getByText(/0\/|Rate limit|Retry failed/).first()).toBeVisible({timeout:15_000});
  const retry=page.getByRole("button",{name:"Retry failed"});
  if(await retry.isVisible()) await retry.click();

  await expect(page.getByRole("combobox",{name:"Scope",exact:true}).locator('option[value="test-guide"]')).toBeAttached({timeout:15_000});
  await page.getByRole("combobox",{name:"Scope",exact:true}).selectOption("test-guide");
  await expect(page).toHaveURL(/guide=test-guide/);
  await expect(page.getByText(/Test guide,.*item 1/).first()).toBeVisible();
  const englishPlaceholder=page.getByText("Bring NIRA card {language}.",{exact:true});
  if(await englishPlaceholder.count()) {
    const row=englishPlaceholder.locator("xpath=ancestor::tr");
    const textarea=row.getByRole("textbox");
    await textarea.fill("Leeta akadi NIRA.");
    await row.getByRole("button",{name:"Save edit"}).click();
    await expect(page.getByRole("alert").first()).toContainText(/Missing|placeholder|protected/i);
  }
});

test("Translate R2 has no serious axe violations", async ({ page }) => {
  await page.goto("/studio/translate?guide=interface&lang=lug");
  const results=await new AxeBuilder({page}).analyze();
  expect(results.violations.filter(v=>v.impact==="critical"||v.impact==="serious")).toEqual([]);
});
