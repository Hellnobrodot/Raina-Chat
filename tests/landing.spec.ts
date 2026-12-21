import { test, expect } from "@playwright/test";
test("test login reacts, opens chat and signs out", async ({ page }) => {
  await page.goto("/chat");
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/");
  await expect(page.locator('[data-framer-name="Page Loader"]')).toHaveCSS(
    "opacity",
    "0",
  );
  await page.getByText("Start for free").first().click();
  await page.locator("[name=username]").fill(" Opkdeveloper ");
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
  await expect(page.locator('[data-framer-name="Page Loader"]')).toHaveCSS(
    "opacity",
    "0",
  );
  await page.locator('[data-framer-name="Menu Button"]').click();
  await page
    .locator('a[href$="/pricing"]:visible')
    .filter({ hasText: "Pricing" })
    .first()
    .click();
  await expect(page).toHaveURL(/\/pricing/);
  const price = (text: string) =>
    page.getByText(text, { exact: true }).filter({ visible: true }).first();
  await expect(price("GH₵10,000")).toBeVisible();
  await page.locator("a").filter({ hasText: "Yearly" }).first().click();
  await expect(price("GH₵8,000")).toBeVisible();
  await page.locator("a").filter({ hasText: "Monthly" }).first().click();
  await expect(price("GH₵5,000")).toBeVisible();
  await page
    .locator("a:visible")
    .filter({ hasText: "Get started free" })
    .first()
    .click();
  await expect(page.locator("[name=username]")).toBeVisible();
});
test("Framer loader, tickers and poster rows", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto("/");
  await expect(page.locator('[data-framer-name="Page Loader"]')).toHaveCSS(
    "opacity",
    "0",
  );
  await expect(
    page.locator('svg[id="2942266250"] path').first(),
  ).toHaveAttribute("d", /^M144 82/);
  await expect(page.locator('[data-framer-name="Page Loader"]')).toHaveCSS(
    "opacity",
    "0",
  );
  for (const selector of [
    '[data-framer-name="Ticker"]',
    '[data-framer-name="Testimonials 1"]',
    '[data-framer-name="Testimonials 2"]',
  ]) {
    const item = page.locator(selector).first();
    await item.evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    await page.waitForTimeout(900);
    const sample = () =>
      item.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return [rect.x, rect.y];
      });
    const start = await sample();
    await expect.poll(sample).not.toEqual(start);
  }
  expect(errors).toEqual([]);
});

test("Raina branding and screenshot viewer", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("nav .framer-7xceey").first()).toHaveCSS(
    "background-color",
    "rgb(4, 102, 200)",
  );
  await expect(page.locator(".framer-qtgofi")).toHaveCSS(
    "background-color",
    "rgb(4, 102, 200)",
  );
  await expect(page.locator('[data-framer-name="Page Loader"]')).toHaveCSS(
    "opacity",
    "0",
  );
  await page.goto("/products/ai");
  const frame = page.locator('[data-screen="research"][role=button]').first();
  await frame.click();
  const dialog = page.locator("dialog.workspace-gallery");
  await expect(dialog).toBeVisible();
  await dialog.locator("select").selectOption("code");
  await expect(dialog.locator("img").first()).toHaveAttribute(
    "src",
    "/workspace/desktop/code.webp",
  );
  await expect(dialog.locator("img").last()).toHaveAttribute(
    "src",
    "/workspace/mobile/code.webp",
  );
  await expect
    .poll(() =>
      dialog
        .locator("img")
        .evaluateAll((images) =>
          images.every((img) => (img as HTMLImageElement).naturalWidth > 0),
        ),
    )
    .toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});
test("phone pages use Raina content and omit template addresses", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".framer-91fspp")).toContainText(
    "Choose a workspace",
  );
  await page.goto("/contact");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator(".framer-1vge3o9")).toBeHidden();
  await expect(page.locator("footer")).toContainText("Twitter");
  await expect(page.locator('footer a[href*="viyako" i]')).toHaveCount(0);
});

test("enterprise guides use Framer articles and swipeable tool links", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/solutions");
  const row = page.locator("#skills .charms");
  await page.locator("#skills [aria-label=Next]").click();
  await expect
    .poll(() => row.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(100);
  await row.locator('[href="/blog/cybersecurity"]').click();
  await expect(page.locator(".raina-article")).toContainText(
    "Build a remediation tracker",
  );
  await expect(page).toHaveURL(/blog\/cybersecurity$/);
  await page.reload();
  await expect(page.locator("h1")).toHaveText(
    "Ethical hacking starts with permission",
  );
  await page.goto("/blog");
  await expect(page.locator("#guides a")).toHaveCount(10);
  await page.locator("#guides a").first().click();
  await expect(page.locator(".raina-article")).toContainText(
    "Access is not a license",
  );
  await expect(page.locator(".framer-690rgp img")).toHaveAttribute(
    "src",
    "/studio/security.webp",
  );
  await page.locator('.raina-article a[href="/terms"]').click();
  await expect(page.locator("body")).toContainText("prior written permission");
  await page.goto("/privacy");
  await expect(page.locator("body")).toContainText("Vercel hosts this site");
});
