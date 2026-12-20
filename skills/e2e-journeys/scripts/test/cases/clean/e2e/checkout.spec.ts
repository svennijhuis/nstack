import { test, expect } from "@playwright/test";
// page.waitForTimeout(1000) in a comment is fine
/* Thread.Sleep in a block
   comment is fine */
test.describe.configure({ mode: "parallel" });
test("J-1 shopper checks out", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("http://localhost:3000/");
  await page.getByLabel("Email").fill("shopper@mail.example.test");
  await page.getByTestId("checkout.form.submit").click();
  await page.getByRole("link", { name: "Read the docs. Then pay. Now." }).click();
  await expect(page.getByText("https://example.test//path")).toBeVisible();
  await page.locator("#main").click();
});
