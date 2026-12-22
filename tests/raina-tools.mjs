import test from "node:test";
import assert from "node:assert/strict";
import {
  assess,
  notifyFor,
  sources,
  ticker,
  reminder,
} from "../lib/rainaTools.ts";
test("Separate files and exact whitespace", async () => {
  const files = sources(
    [
      "```html",
      "<p>Hello</p>",
      "```",
      "```javascript main.js",
      "let a=1;  ",
      "```",
      "```js main.js",
      "a++",
      "```",
    ].join("\n"),
  );
  assert.deepEqual(
    files.map((x) => x.name),
    ["index.html", "main.js", "main-2.js"],
  );
  assert.equal(await files[1].text(), "let a=1;  \n");
});
test("Closed bars, freshness, crossover direction and deduplication", () => {
  const now = 30000000;
  const candles = Array.from({ length: 21 }, (_, i) => [
    29700 - i * 300,
    0,
    0,
    0,
    100,
  ]);
  candles.unshift([30000, 0, 0, 0, 500]);
  assert.equal(assess(candles, now).side, "HOLD");
  candles[1][4] = 105;
  const q = assess(candles, now);
  assert.equal(q.side, "BUY");
  assert.ok(notifyFor(q, 0, "BUY"));
  assert.ok(!notifyFor(q, q.time, "BUY"));
  assert.ok(!notifyFor(q, 0, "SELL"));
  candles[1][4] = 95;
  assert.equal(assess(candles, now).side, "SELL");
  assert.throws(() => assess(candles, now + 600000));
  assert.throws(() => assess(candles.slice(0, -1), now));
});
test("Reminder limits and market context", () => {
  assert.equal(reminder("remind me in 2 hours"), 120);
  assert.equal(reminder("remind me in 30 hours"), 0);
  assert.equal(
    ticker([
      { role: "user", text: "ETH" },
      { role: "user", text: "buy now?" },
    ]),
    "ETH",
  );
  assert.equal(
    ticker([
      { role: "user", text: "ETH" },
      { role: "user", text: "XAUUSD" },
    ]),
    "",
  );
});
