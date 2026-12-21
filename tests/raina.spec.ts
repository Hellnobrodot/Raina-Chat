import {openChat} from "./session";
import { test, expect, Page } from "@playwright/test";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
test.beforeEach(async ({ page }) => {
  await openChat(page);
  await expect(
    page.getByRole("heading", { name: "Welcome, Alex!" }),
  ).toBeVisible();
  await page.waitForFunction(() =>
    document.documentElement.hasAttribute("data-theme"),
  );
});
test("send, persist, rename, pin, search, archive and delete a chat", async ({
  page,
}) => {
  await page
    .getByLabel("Message", { exact: true })
    .fill("Help me plan a business");
  await button(page, "Send message").click();
  await expect(page.getByRole("table")).toBeVisible();
  await expect(button(page, "Copy response")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("table")).toBeVisible();
  await button(page, "Options for Help me plan a business").click();
  await button(page, "Rename").click();
  const title = page.getByLabel("Chat title");
  await title.fill("Launch checklist");
  await title.press("Enter");
  const menu = button(page, "Options for Launch checklist");
  await menu.click();
  await button(page, "Pin").click();
  await expect(button(page, "Pinned")).toBeVisible();
  await page.getByRole("searchbox").fill("checklist");
  await expect(button(page, "Build a portfolio website")).toHaveCount(0);
  await menu.click();
  await button(page, "Archive").click();
  await expect(menu).toHaveCount(0);
  await button(page, "Settings").click();
  await button(page, "History and data").click();
  await button(page, "View archived chats").click();
  await button(page, "Restore").click();
  await button(page, "Close").click();
  await menu.click();
  await button(page, "Delete").click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete", exact: true })
    .click();
  await expect(menu).toHaveCount(0);
});
test("tools and file chips", async ({ page }) => {
  await button(page, "Tools").click();
  await page.getByRole("switch", { name: "Canvas" }).click();
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(button(page, "Canvas")).toBeVisible();
  await button(page, "Attach").click();
  const event = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: /Files/ }).click();
  await (
    await event
  ).setFiles({
    name: "notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("hello"),
  });
  await button(page, "notes.txt").click();
  await expect(button(page, "Send message")).toHaveCount(0);
});
test("temporary chat does not persist", async ({ page }) => {
  await button(page, "Temporary Chat").click();
  await page
    .getByLabel("Message", { exact: true })
    .fill("Hello from a temporary chat");
  await button(page, "Send message").click();
  await expect(button(page, "Copy response")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Hello from a temporary chat")).toHaveCount(0);
});
test("OPK keeps the current conversation and draft", async ({ page }) => {
  await button(page, "Build a portfolio website").click();
  const draft = page.getByRole("textbox", { name: "Message" });
  await draft.fill("Show me the JavaScript");
  await page.getByLabel("Message", { exact: true }).click();
  await button(page, "Select model, Raina").click();
  await button(page, "Choose model").click();
  await button(page, "OPK Developer").click();
  await expect(button(page, "Select model, OPK Developer")).toBeVisible();
  await expect(draft).toHaveValue("Show me the JavaScript");
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(page.locator("iframe")).toHaveCount(0);
  await button(page, "Send message").click();
  await expect(page.getByRole("article")).toHaveCount(2);
});
test("mobile model sheet applies selection after Done", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel("Message", { exact: true }).click();
  await button(page, "Select model, Raina").click();
  await button(page, "Choose model").click();
  await button(page, "OPK Developer").click();
  await button(page, "Done").click();
  await expect(button(page, "Select model, OPK Developer")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Message" })).toBeVisible();
});
for (const [width, height] of [
  [390, 844],
  [360, 800],
  [820, 900],
  [1280, 810],
]) {
  test("responsive " + width + "x" + height, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await expect(button(page, "Attach")).toBeInViewport();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if (width < 768) {
      await button(page, "Toggle sidebar").click();
      const drawer = page.getByRole("dialog", { name: "Sidebar" });
      await expect(drawer.getByText("Recent")).toBeVisible();
      await expect(drawer.getByText("Home")).toHaveCount(0);
      await expect(drawer.getByText("Projects", { exact: true })).toBeVisible();
      await expect(button(page, "Install app").first()).toBeVisible();
      await button(page, "Close sidebar").click();
      await page
        .getByRole("navigation", { name: "Main navigation" })
        .getByRole("button", { name: "More", exact: true })
        .click();
      await button(page, "Space").click();
      await expect(
        page.getByRole("heading", { name: "Library", level: 1 }),
      ).toBeVisible();
    }
  });
}

test("drawer tracks touch, ignores vertical scroll and preserves a draft", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const draft = page.getByLabel("Message", { exact: true });
  await draft.fill("Keep this draft");
  await draft.blur();
  const session = await page.context().newCDPSession(page);
  const touch = async (
    type: "touchStart" | "touchMove" | "touchEnd",
    x = 0,
    y = 350,
  ) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y }],
    });
  const drawer = page.getByRole("dialog", { name: "Sidebar" });
  await touch("touchStart", 22);
  await touch("touchMove", 35, 210);
  await touch("touchEnd");
  await expect(drawer).toHaveCount(0);
  await touch("touchStart", 20);
  await touch("touchMove", 200);
  const panel = page.locator('aside[aria-label="Sidebar"]');
  await expect(panel).toBeAttached();
  await expect
    .poll(async () => (await panel.boundingBox())?.x)
    .toBeLessThan(-100);
  await touch("touchMove", 330);
  await touch("touchEnd");
  await expect(drawer).toBeInViewport({ ratio: 0.95 });
  await page.waitForTimeout(450);
  await touch("touchStart", 310);
  await touch("touchMove", 120);
  await touch("touchEnd");
  await expect(panel).toHaveCount(0);
  await expect(draft).toHaveValue("Keep this draft");
});
test("mobile attachments, provider search and royal blue send", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel("Message", { exact: true }).fill("Test");
  await expect(button(page, "Send message").locator("span")).toHaveCSS(
    "background-color",
    "rgb(4, 102, 200)",
  );
  await button(page, "Attach").click();
  for (const label of ["Camera", "Photos", "Files", "Plugins"])
    await expect(
      page
        .getByRole("dialog")
        .getByRole("button", { name: label, exact: true }),
    ).toBeVisible();
  await button(page, "Plugins").click();
  const search = page.getByPlaceholder("Search plugins");
  await expect(search).toBeInViewport();
  await page.getByText("Figma", { exact: true }).scrollIntoViewIfNeeded();
  await expect(search).not.toBeInViewport();
  await search.fill("Gmail");
  await expect(page.getByText("Gmail", { exact: true })).toBeVisible();
  await expect(page.locator("img[src*=gmail]")).toHaveJSProperty(
    "complete",
    true,
  );
});
test("OPK effort stays by the composer and persists", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.getByLabel("Message", { exact: true }).click();
  await button(page, "Select model, Raina").click();
  await button(page, "Choose model").click();
  await button(page, "OPK Developer").click();
  await button(page, "Done").click();
  await button(page, "Select model, OPK Developer").click();
  const range = page.getByRole("slider", { name: "Effort" });
  await range.press("End");
  await expect(range).toHaveAttribute("aria-valuetext", "Ultra");
  expect((await range.boundingBox())!.y).toBeGreaterThan(400);
  await page.reload();
  await page.getByLabel("Message", { exact: true }).click();
  await button(page, "Select model, OPK Developer").click();
  await expect(range).toHaveValue("4");
});
test("Aether and connected risk", async ({ page }) => {
  await page.route("https://gateway.invalid/**", (route) =>
    route.fulfill({
      json: {
        status: "Connected",
        riskEnforced: true,
        balance: 500,
        count: 0,
        dayPnl: 0,
        quote: 2650,
        contract: 100,
      },
    }),
  );
  await page.evaluate(() => {
    localStorage.setItem(
      "aether.FXIurl",
      JSON.stringify("https://gateway.invalid"),
    );
    localStorage.setItem("aether.selectedMode", JSON.stringify("Semi-auto"));
  });
  await page.reload();
  await page.setViewportSize({ width: 360, height: 800 });
  await button(page, "AETHER").click();
  await page.getByText("FXI", { exact: true }).click();
  await button(page, "Signal reader").click();
  await page
    .getByPlaceholder(/BUY XAUUSD/)
    .fill("BUY XAUUSD 2650 SL 2640 TP 2670");
  await expect(page.getByText(/Risk \$10.00/)).toBeVisible();
  await page.getByLabel("Lots", { exact: true }).fill("0.5");
  await expect(page.getByText(/Blocked: 0.5/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: /stop trading|stop all trading/i }),
  ).toHaveCount(1);
});
test("plan switching and other worlds", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await button(page, "Toggle sidebar").click();
  await button(page, "Settings").click();
  await button(page, "Upgrade to Raina Pro").click();
  expect(
    await page
      .locator("[data-swipe]")
      .first()
      .evaluate((el) => el.getBoundingClientRect().right),
  ).toBeLessThanOrEqual(390);
  await button(page, "Enterprise").click();
  await expect(page.getByText("Raina Enterprise")).toBeVisible();
  await button(page, "Close").click();
  await button(page, "AETHER").click();
  for (const world of ["Car", "House", "Journal"]) {
    await page.getByText(world, { exact: true }).click();
    await expect(page.locator(".world h2").first()).toHaveText(world);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
    await page.evaluate(() => history.back());
  }
});
test("mobile temporary mode and general preferences", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await button(page, "Temporary Chat").click();
  await button(page, "Personalized").click();
  await page.getByRole("radio", { name: /^Unpersonalized/ }).click();
  await button(page, "Done").click();
  await expect(button(page, "Unpersonalized")).toBeVisible();
  await button(page, "Temporary Chat").click();
  await button(page, "Toggle sidebar").click();
  await button(page, "Settings").click();
  await button(page, "Help").click();
  await button(page, "Licenses").click();
  await expect(page.getByText("motion · MIT")).toBeVisible();
  await page.evaluate(() => history.back());
  await button(page, "General").click();
  await page.getByText("Reference photos", { exact: false }).first().click();
  await page.getByRole("button", { name: /^Face photo/ }).click();
  await page
    .locator(".photo-dialog input")
    .first()
    .setInputFiles("public/raina192.png");
  await expect(page.getByAltText("Face photo")).toBeVisible();
  await page.evaluate(() => history.back());
  await page.getByText("Visual answers").click();
  await button(page, "Simple").click();
  await page.getByRole("switch", { name: "Homepage suggestions" }).click();
  await button(page, "Close").click();
  await expect(button(page, "Write an email")).toHaveCount(0);
});
test("main swipe follows finger and holds", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const c = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x = 0) =>
    c.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y: 240 }],
    });
  await touch("touchStart", 320);
  await touch("touchMove", 160);
  const h = page.getByRole("heading", { name: "Welcome, Alex!" });
  await expect.poll(async () => (await h.boundingBox())!.x).toBeLessThan(-100);
  const x = (await h.boundingBox())!.x;
  await page.waitForTimeout(250);
  expect((await h.boundingBox())!.x).toBeCloseTo(x, 0);
  await touch("touchEnd");
  await expect(page.getByText("FXI", { exact: true })).toBeInViewport();
  await page.waitForTimeout(550);
  await touch("touchStart", 310);
  await touch("touchMove", 60);
  await touch("touchEnd");
  await expect(page.getByText("Hold to pin")).toBeInViewport();
});
