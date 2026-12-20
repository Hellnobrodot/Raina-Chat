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
