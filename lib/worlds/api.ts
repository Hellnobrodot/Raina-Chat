export type Trade = {
  id: string;
  pair: string;
  entry: number;
  exit: number;
  pnl: number;
  time: number;
  screenshot?: string;
  paper?: boolean;
};
export type Snapshot = {
  riskEnforced?: boolean;
  autoActive?: boolean;
  status: "Connected" | "VPS Offline" | "Disconnected";
  demo?: boolean;
  positions?: {
    symbol: string;
    side: "Buy" | "Sell";
    lots: number;
    entry: number;
    price: number;
    pnl: number;
  }[];
  currency?: string;
  balance?: number;
  equity?: number;
  margin?: number;
  trades?: Trade[];
  dayPnl?: number;
  count?: number;
  lat?: number;
  lng?: number;
  fuel?: number;
  speed?: number;
  engine?: boolean;
  locked?: boolean;
  parked?: string;
  trips?: { distance: number; time: string }[];
  gate?: boolean;
  lights?: boolean;
  plug?: boolean;
  camera?: string;
  quote?: number;
  contract?: number;
  time?: number;
  text?: string;
  trend?: string;
  support?: number;
  resistance?: number;
  breakout?: string;
  verdict?: string;
  reason?: string;
  ok?: boolean;
};
export async function request(
  base: string,
  action: string,
  body: object = {},
): Promise<Snapshot> {
  if (base === "desktop-mt5") {
    if (!["status", "quote", "disconnect"].includes(action))
      throw Error("View only");
    const session = sessionStorage.getItem("fxi-view");
    if (!session) return { status: "Disconnected" };
    const response = await fetch("http://127.0.0.1:3030/api/fxi/" + action, {
      method: "POST",
      credentials: "omit",
      redirect: "error",
      cache: "no-store",
      headers: { "Content-Type": "application/json", "X-FXI-Session": session },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(25000),
    });
    if (!response.ok) throw Error("Open MT5 and try again.");
    const data = await response.json();
    if (data.status === "Disconnected") sessionStorage.removeItem("fxi-view");
    return data;
  }
  if (
    base === "local-mt5" &&
    ["localhost", "127.0.0.1"].includes(location.hostname)
  ) {
    const res = await fetch("/api/fxi/" + action, {
      method: "POST",
      credentials: "same-origin",
      redirect: "error",
      cache: "no-store",
      headers: { "Content-Type": "application/json", "X-Raina-Chat": "1" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok)
      throw Error(
        "I couldn’t reach MT5. Check your login and broker server, then try again.",
      );
    return res.json();
  }
  const url = new URL(base);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw Error("Use an HTTPS gateway without credentials or query parameters");
  const res = await fetch(base.replace(/\/$/, "") + "/" + action, {
    method: "POST",
    credentials: "include",
    redirect: "error",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok)
    throw Error("Gateway rejected " + action + " (" + res.status + ")");
  const value = await res.json();
  if (!value || typeof value !== "object" || value.ok === false)
    throw Error("Request declined");
  return value;
}
