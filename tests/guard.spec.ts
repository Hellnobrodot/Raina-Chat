import { test, expect } from "@playwright/test";
import { defaults, guard, parse } from "../lib/worlds/fxi";
test("risk limits reject malformed signals, excessive risk and restricted periods", () => {
  const run = (
    delta: Partial<typeof defaults>,
    pnl = 0,
    count = 0,
    when = "2026-12-17T13:00Z",
  ) =>
    guard(
      { ...defaults, ...delta },
      0.01,
      "XAUUSD",
      pnl,
      count,
      10,
      new Date(when),
    );
  expect(run({})).toBe("");
  expect(run({ loss: 9 })).toBeTruthy();
  expect(run({}, -11)).toBeTruthy();
  expect(run({}, 50)).toBeTruthy();
  expect(run({}, 0, 5)).toBeTruthy();
  expect(run({ blocked: "GBPUSD, XAUUSD" })).toBeTruthy();
  expect(run({}, 0, 0, "2026-12-18T16:00Z")).toBeTruthy();
  expect(parse("SELL XAUUSD 2650 SL 2640 TP 2670")).toBeUndefined();
  expect(parse("Forwarded BUY XAUUSD 2650 SL 2640 TP 2670")?.tp).toBe(2670);
});
