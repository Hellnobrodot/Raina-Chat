import {openChat} from "./session";
import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2 });
test("mobile text, sender colour, composer and navigation", async ({
  page,
}) => {
  await openChat(page);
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
  await page.evaluate(() =>
    document.documentElement.style.setProperty("--chat-size", "21px"),
  );
  await expect(page.locator(".markdown p").first()).toHaveCSS(
    "font-size",
    "14px",
  );
  await expect(page.locator(".markdown").first()).toHaveCSS(
    "font-size",
    "14px",
  );
  await expect(
    page.locator('nav[aria-label="Main navigation"] svg').first(),
  ).toHaveAttribute("width", "26");
});
test("new release waits for an idle screen and refreshes once", async ({
  page,
}) => {
  await openChat(page);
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
  await openChat(page);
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
test("AETHER switches, gate records and nested Back", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "aether.Houseurl",
      JSON.stringify("https://gateway.invalid"),
    ),
  );
  let open = false;
  await page.route("https://gateway.invalid/**", (route) => {
    if (route.request().url().endsWith("/command"))
      open = route.request().postDataJSON().command === "Open gate";
    return route.fulfill({
      json: { status: "Connected", ok: true, gate: open },
    });
  });
  await openChat(page);
  const tap = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await tap("AETHER");
  await page.getByText("House", { exact: true }).click();
  const gate = page.getByRole("switch", { name: "Front gate" });
  await expect(gate).toBeEnabled();
  await gate.click();
  await tap("Cancel");
  await expect(gate).not.toBeChecked();
  await gate.click();
  await tap("Confirm");
  await expect(gate).toBeChecked();
  await gate.click();
  await tap("Confirm");
  await expect(gate).not.toBeChecked();
  await tap("Gate activity");
  await tap("Today");
  await expect(page.locator(".world section strong")).toHaveText("1");
  await tap("7 days");
  await expect(page.locator(".world section strong")).toHaveText("1");
  await page.evaluate(() => history.back());
  await expect(gate).toBeVisible();
});
test("Vehicle rotation stays in Car and journal saves a dated reflection", async ({
  page,
}) => {
  await openChat(page);
  const tap = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await tap("AETHER");
  await page.getByText("Car", { exact: true }).click();
  const slider = page.getByRole("slider", { name: "Vehicle rotation" });
  await slider.hover();
  await page.mouse.down();
  await page.mouse.move(290, 290, { steps: 8 });
  await page.mouse.up();
  await expect(slider).not.toHaveAttribute("aria-valuenow", "50");
  await page.evaluate(() => history.back());
  await page.getByText("Journal", { exact: true }).click();
  await tap("Reflection");
  await page.getByLabel("Daily reflection").fill("Patience");
  await tap("Done");
  await expect(page.getByText("Patience")).toBeVisible();
});
test("FXI displays the connected balance separately from paper and charts closed trades", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "aether.FXIurl",
      JSON.stringify("https://gateway.invalid"),
    );
    localStorage.setItem("aether.selectedMode", JSON.stringify("Off"));
  });
  await page.route("https://gateway.invalid/**", (route) =>
    route.fulfill({
      json: {
        status: "Connected",
        balance: 1260.75,
        trades: [
          {
            id: "x",
            pair: "EURUSD",
            entry: 1,
            exit: 2,
            time: Date.now(),
            pnl: 10.75,
          },
        ],
      },
    }),
  );
  await openChat(page);
  await page.getByRole("button", { name: "AETHER", exact: true }).click();
  await page.getByText("FXI", { exact: true }).click();
  await expect(page.locator(".balance strong")).toHaveText("$1260.75");
  await page.getByRole("button", { name: "Performance", exact: true }).click();
  await expect(page.locator(".world section strong")).toHaveText("$10.75");
});
test("FXI opens setup outside chat and releases the model picker", async ({
  page,
}) => {
  await openChat(page);
  const tap = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.getByLabel("Message", { exact: true }).click();
  for (const n of ["Select model, Raina", "Choose model", "FXI", "Done"])
    await tap(n);
  await expect(page.getByText("FXI setup")).toBeVisible();
  await tap("Connect MT5");
  await tap("Home");
  await expect(page.locator(".fxform")).toHaveCount(0);
  await expect(page.getByLabel("Message", { exact: true })).toBeVisible();
});
test("Monitor observes mocked quotes and ends without ordering", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "aether.FXIurl",
      JSON.stringify("https://gateway.invalid"),
    ),
  );
  const requests: string[] = [];
  await page.route("https://gateway.invalid/**", (route) => {
    requests.push(route.request().url().split("/").at(-1)!);
    return route.fulfill({
      json: { status: "Connected", quote: 1.023, balance: 500 },
    });
  });
  await openChat(page);
  await page.getByRole("button", { name: "AETHER", exact: true }).click();
  await page.getByText("FXI", { exact: true }).click();
  await page.getByRole("button", { name: /Market watch/ }).click();
  await page.getByText("Start session").click();
  await page.getByText("Start monitoring").click();
  await expect(page.getByText(/1 quotes/)).toBeVisible();
  await page.getByRole("button", { name: /End session/ }).click();
  expect(requests.every((r) => ["status", "quote"].includes(r))).toBeTruthy();
});
test("Live FXI permissions and stops require confirmation", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "aether.FXIurl",
      JSON.stringify("https://gateway.invalid"),
    ),
  );
  const actions: string[] = [];
  await page.route("https://gateway.invalid/**", (route) => {
    const action = route.request().url().split("/").at(-1)!;
    actions.push(action);
    return route.fulfill({
      json: {
        ok: true,
        status: "Connected",
        balance: 2000,
        dayPnl: 0,
        count: 0,
        riskEnforced: true,
      },
    });
  });
  await openChat(page);
  const tap = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await tap("AETHER");
  await page.getByText("FXI", { exact: true }).click();
  await tap("Trading mode");
  await tap("Semi-auto");
  await tap("Cancel");
  await expect(page.getByText("Stop trading", { exact: true })).toHaveCount(0);
  await tap("Semi-auto");
  await tap("Enable review");
  await tap("Stop trading");
  await tap("Cancel");
  expect(actions).not.toContain("stop");
  await tap("Stop trading");
  await tap("Stop new orders");
  await expect(page.getByText("Stop acknowledged")).toBeVisible();
  expect(actions.filter((a) => a === "stop")).toHaveLength(1);
  expect(actions).not.toContain("order");
});
test("Light confirmation cancels without commands and covers both directions", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "aether.Houseurl",
      JSON.stringify("https://gateway.invalid"),
    ),
  );
  let lights = false;
  const commands: string[] = [];
  await page.route("https://gateway.invalid/**", (route) => {
    if (route.request().url().endsWith("/command")) {
      const command = route.request().postDataJSON().command;
      commands.push(command);
      lights = command === "Lights on";
    }
    return route.fulfill({ json: { status: "Connected", ok: true, lights } });
  });
  await openChat(page);
  const tap = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await tap("AETHER");
  await page.getByText("House", { exact: true }).click();
  const control = page.getByRole("switch", { name: "Lighting" });
  await control.click();
  await tap("Cancel");
  expect(commands).toEqual([]);
  for (const state of ["on", "off"]) {
    await control.click();
    await expect(page.getByRole("dialog")).toContainText(
      "Lights " + state + "?",
    );
    await tap("Confirm");
    await expect(control).toHaveAttribute(
      "aria-checked",
      String(state === "on"),
    );
  }
  expect(commands).toEqual(["Lights on", "Lights off"]);
});
test("Raina rotates while a reply is pending", async ({ page }) => {
  await openChat(page);
  await page.waitForFunction(
    () => document.documentElement.style.getPropertyValue("--chat-size") !== "",
  );
  await page.getByLabel("Message", { exact: true }).fill("Hello");
  await page.evaluate(() => {
    const frames = new Set<string>();
    Object.assign(window, { framesSeen: frames });
    const sample = () => {
      const mark = document.querySelector('[aria-label="Thinking"] svg');
      if (mark) frames.add(getComputedStyle(mark).transform);
      if (frames.size < 2) requestAnimationFrame(sample);
    };
    sample();
  });
  await page.getByRole("button", { name: "Send message" }).click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as Window & { framesSeen?: Set<string> }).framesSeen?.size,
      ),
    )
    .toBeGreaterThan(1);
  await expect(page.getByLabel("Thinking", { exact: true })).toHaveCount(0);
});
