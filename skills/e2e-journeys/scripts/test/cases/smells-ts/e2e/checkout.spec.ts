import { test, expect } from "@playwright/test";
test.only("J-1", async ({ page }) => {
  await page.waitForTimeout(500);
  await new Promise((r) => setTimeout(r, 100));
  await page.locator("//div[@id='x']").click();
  await page.locator("div.card .body .btn").click();
  await page.locator("ul > li:nth-child(2)").click();
  await page.click(".a .b");
  const id = crypto.randomUUID();
  const n = Math.random();
});
test.skip("J-2", async () => {});
xit("J-3", async () => {});
