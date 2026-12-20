import { request } from "./api";
export function connect(url: string, settings: object) {
  return request(url, "connect", settings);
}
export function stopAllTrades(url: string, close: boolean) {
  return request(url, "stop", { close });
}
export function parse(text: string) {
  const m = text
    .toUpperCase()
    .replace(/[^A-Z0-9.]+/g, " ")
    .match(
      /\b(BUY|SELL) (?:LIMIT |STOP )?([A-Z]{6}) (?:ENTRY )?([\d.]+) SL ([\d.]+) TP1? ([\d.]+)/,
    );
  if (!m) return;
  const [, side, pair, a, b, c] = m,
    entry = +a,
    sl = +b,
    tp = +c,
    sign = side === "BUY" ? 1 : -1;
  if (
    [entry, sl, tp].every((v) => Number.isFinite(v) && v > 0) &&
    (entry - sl) * sign > 0 &&
    (tp - entry) * sign > 0
  )
    return { side, pair, entry, sl, tp, sign };
}
export const defaults = {
  loss: 20,
  profit: 50,
  lot: 0.1,
  trades: 5,
  start: "00:00",
  end: "23:59",
  friday: "16:00",
  blocked: "",
};
export function guard(
  g: typeof defaults,
  lot: number,
  pair: string,
  pnl: number,
  count: number,
  risk: number,
  now = new Date(),
) {
  const clock = now.toISOString().slice(11, 16);
  if (
    ![lot, g.loss, g.profit, g.lot, g.trades, risk].every(
      (n) => Number.isFinite(n) && n > 0,
    ) ||
    !Number.isInteger(g.trades) ||
    !Number.isFinite(pnl) ||
    !Number.isInteger(count) ||
    count < 0
  )
    return "Missing risk data or invalid limits";
  if (lot > g.lot)
    return "Blocked: " + lot + " lot exceeds " + g.lot + " maximum";
  if (pnl - risk < -g.loss || pnl >= g.profit || count >= g.trades)
    return "Daily limit would be exceeded";
  if (
    !g.start ||
    !g.end ||
    !g.friday ||
    clock < g.start ||
    clock > g.end ||
    (now.getUTCDay() === 5 && clock >= g.friday)
  )
    return "Outside trading hours";
  if (
    g.blocked
      .toUpperCase()
      .split(/[,\s]+/)
      .includes(pair)
  )
    return "Blocked pair";
  return "";
}
