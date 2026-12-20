import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 360, height: 800 } });
test("mobile text, sender colour, composer and navigation", async ({
  page,
}) => {
  await page.goto("/");
  const message = page.getByLabel("Message", { exact: true });
  const box = page.locator("div:has(> .entry)");
  await expect(message).toBeVisible();
  const border = await box.evaluate((el) => getComputedStyle(el).borderColor);
  await message.fill("Hello");
  await expect(box).toHaveCSS("border-color", border);
  await expect(message).toHaveCSS("outline-style", "none");
  await page.getByRole("button", { name: "Send message" }).click();
  const bubble = page.locator(".userMsg > div").first();
  await expect(bubble).toHaveCSS("background-color", "rgb(4, 102, 200)");
  await expect(bubble).toHaveCSS("font-size", "14px");
  await expect(page.locator(".markdown").first()).toHaveCSS(
    "font-size",
    "15px",
  );
  await expect(
    page.locator('nav[aria-label="Main navigation"] svg').first(),
  ).toHaveAttribute("width", "26");
});
test("new release waits for an idle screen and refreshes once", async ({
  page,
}) => {
  await page.goto("/");
  const message = page.getByLabel("Message", { exact: true });
  await message.fill("Keep this draft");
  let checks = 0;
  await page.route("**/release.json", (route) => {
    checks++;
    return route.fulfill({ json: { build: "new-version" } });
  });
  const resume = () =>
    page.evaluate(() => window.dispatchEvent(new Event("online")));
  await resume();
  await expect(message).toHaveValue("Keep this draft");
  expect(checks).toBe(0);
  await message.fill("");
  await page.getByRole("heading").first().click();
  await Promise.all([
    page.waitForEvent("framenavigated", {
      predicate: (f) => f === page.mainFrame(),
    }),
    resume(),
  ]);
  await expect(message).toBeVisible();
  await resume();
  await expect
    .poll(async () => {
      await resume();
      return checks;
    })
    .toBeGreaterThanOrEqual(2);
  expect(
    await page.evaluate(() => sessionStorage.getItem("raina.refresh")),
  ).toBe("new-version");
});
test("Back unwinds nested settings, AETHER worlds, tabs and temporary chat", async ({
  page,
}) => {
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const back = async () => {
    await page.evaluate(() => history.back());
    await page.waitForTimeout(320);
  };
  await button("Toggle sidebar").click();
  await button("Settings").click();
  await button("General").click();
  await page.getByText("Reference photos").first().click();
  await back();
  await expect(page.getByText("Appearance")).toBeVisible();
  await back();
  await expect(page.getByPlaceholder("Search settings")).toBeVisible();
  await back();
  await expect(button("Temporary Chat")).toBeVisible();
  const icon = await button("Temporary Chat").boundingBox();
  expect(icon!.width).toBe(icon!.height);
  await button("AETHER").click();
  await page.getByText("House", { exact: true }).click();
  await back();
  await expect(page.getByText("FXI", { exact: true })).toBeVisible();
  await back();
  await expect(button("Temporary Chat")).toBeVisible();
  await button("Temporary Chat").click();
  await button("Personalized").click();
  await back();
  await expect(button("Personalized")).toBeVisible();
  await back();
  await expect(page.getByText("Welcome, Alex!")).toBeVisible();
});
