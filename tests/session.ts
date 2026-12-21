import type { Page } from "@playwright/test";
export async function openChat(page: Page) {
  await page.goto("/login");
  if (new URL(page.url()).pathname === "/login") {
    await page.locator("[name=username]").fill("opkdeveloper");
    await page
      .locator("[name=password]")
      .fill(process.env.RAINA_TEST_PASSWORD!);
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await page.waitForURL(/\/chat/);
  }
}
