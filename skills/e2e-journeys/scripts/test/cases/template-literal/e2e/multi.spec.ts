const body = `line one
glob a/* not a comment
end`;
test("J-1", async ({ page }) => {
  await page.waitForTimeout(1);
});
