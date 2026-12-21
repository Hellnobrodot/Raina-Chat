import { test, expect } from "@playwright/test";
test("test login reacts, opens chat and signs out", async ({ page }) => {
  await page.goto("/chat");
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/");
  await page.getByText("Start for free").first().click();
  await page.locator("[name=username]").fill("opkdeveloper");
  const password = page.locator("[name=password]");
  await password.fill("wrong");
  const button = page.getByRole("button", { name: "Log in", exact: true });
  await button.click();
  await expect(page.locator(".sad")).toBeVisible();
  await expect(
    page.getByRole("alert").filter({ hasText: "Incorrect" }),
  ).toBeVisible();
  await password.fill(process.env.RAINA_TEST_PASSWORD!);
  await button.click();
  await expect(page.locator(".happy")).toBeVisible();
  await expect(page.getByLabel("Message", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Account menu" }).first().click();
  await page.getByText("Log Out", { exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/chat");
  await expect(page).toHaveURL(/\/login$/);
});
test("mobile pricing and login", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  await page.getByLabel("Toggle menu").click();
  await page.getByRole("link", { name: "Pricing", exact: true }).click();
  await expect(page.getByText("GH₵ 10,000")).toBeVisible();
  await page.getByText("Get started").click();
  await expect(page.locator("[name=username]")).toBeVisible();
});
