import {openChat} from "./session";
import { test, expect } from "@playwright/test";
test.use({
  viewport: { width: 360, height: 760 },
  deviceScaleFactor: 2,
  hasTouch: true,
  isMobile: true,
});
test("Home stays selected after launch from AETHER", async ({ page }) => {
  await openChat(page);
  await page.getByRole("button", { name: "AETHER", exact: true }).tap();
  await expect(page.locator(".buddy")).toBeVisible();
  await page.evaluate(() => {
    let key = "raina.workspace.v1",
      db = JSON.parse(localStorage.getItem(key)!);
    delete db.settings.homeLaunch;
    db.settings.start = "Last used";
    localStorage.setItem(key, JSON.stringify(db));
    localStorage.setItem("raina.world", "AETHER");
  });
  await page.reload();
  await expect(page.getByText("Write an email")).toBeVisible();
  await expect(page.locator(".buddy")).toHaveCount(0);
  await page.getByRole("button", { name: "AETHER", exact: true }).tap();
  await expect(page.locator(".buddy")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Write an email")).toBeVisible();
});
test("long press, select text, copy and share just this prompt", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      value: async ({ text }: { text: string }) =>
        sessionStorage.setItem("shared", text),
    });
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) =>
          sessionStorage.setItem("copied", text),
      },
    });
  });
  await openChat(page);
  await page.waitForFunction(
    () => document.documentElement.style.getPropertyValue("--chat-size") !== "",
  );
  const prompt = "A short test\n\nWith another paragraph.";
  await page.getByLabel("Message", { exact: true }).fill(prompt);
  await page.getByRole("button", { name: "Send message" }).tap();
  await expect(page.locator(".markdown")).toBeVisible();
  const bubble = page.locator(".prompt-bubble");
  const session = await page.context().newCDPSession(page);
  async function hold() {
    const b = (await bubble.boundingBox())!;
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }],
    });
    await page.waitForTimeout(600);
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect(page.locator("dialog time")).toContainText("Today");
  }
  await hold();
  await page.getByRole("button", { name: "Select text" }).tap();
  await expect(page.locator(".reader p")).toHaveCSS("user-select", "text");
  expect(await page.locator(".reader p").textContent()).toBe(prompt);
  await page.evaluate(() => history.back());
  await expect(page.locator("dialog")).toHaveCount(0);
  await hold();
  await page
    .locator("dialog")
    .getByRole("button", { name: "Copy", exact: true })
    .tap();
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem("copied")))
    .toBe(prompt);
  await hold();
  await page.getByRole("button", { name: "Share prompt" }).tap();
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem("shared")))
    .toBe(prompt);
});
