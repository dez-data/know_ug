import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("R4 review queue tabs, permissions, contributor diff and checks", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/studio/review");
  await expect(page.getByRole("heading", { name: "Review queue" })).toBeVisible();
  await page.getByRole("tab", { name: "My work" }).click();
  await expect(page.getByRole("heading", { name: "My work" })).toBeVisible();

  const lugandaGroup = page.getByRole("heading", { name: /luganda|lug/i }).first();
  if (await lugandaGroup.count()) {
    const card = lugandaGroup.locator("..");
    await expect(card.getByRole("button", { name: "Bulk approve" })).toBeEnabled();
    await card.getByRole("button", { name: "Bulk approve" }).click();
  }
  const refusalPage = await page.context().newPage();
  await refusalPage.goto("/studio/translate?lang=ach");
  await expect(refusalPage.getByText(/Mark reviewed unavailable/i)).toBeVisible();
  await refusalPage.close();
  await page.goto("/studio/review");
  await page.getByRole("tab", { name: "From contributors" }).click();
  await expect(page.getByText(/Approvals happen on GitHub/).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: /Fixture contributor change/ })).toBeVisible();
  await expect(page.getByText("Live items added: Bring the fixture document.", { exact: true })).toBeVisible();
  await expect(page.getByText(/Permissions: Failed/i)).toBeVisible();

  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((violation) => violation.impact === "critical" || violation.impact === "serious")).toEqual([]);
});
