import type { Message } from "./data";
const types: Record<string, string> = {
  javascript: "js",
  js: "js",
  jsx: "jsx",
  html: "html",
  html5: "html",
  css: "css",
  typescript: "ts",
  ts: "ts",
  tsx: "tsx",
  python: "py",
  py: "py",
  json: "json",
  sql: "sql",
  bash: "sh",
  sh: "sh",
  java: "java",
  php: "php",
  cpp: "cpp",
  c: "c",
  rust: "rs",
  go: "go",
  markdown: "md",
  yaml: "yaml",
  svg: "svg",
  xml: "xml",
  powershell: "ps1",
  ruby: "rb",
  swift: "swift",
  kotlin: "kt",
  kt: "kt",
  kts: "kts",
  gradle: "gradle",
  dart: "dart",
  scala: "scala",
  lua: "lua",
  r: "r",
  cs: "cs",
  csharp: "cs",
  vue: "vue",
  svelte: "svelte",
  dockerfile: "dockerfile",
  toml: "toml",
  scss: "scss",
  mjs: "mjs",
  md: "md",
  yml: "yml",
  groovy: "groovy",
  glsl: "glsl",
  hlsl: "hlsl",
  swiftui: "swift",
  ino: "ino",
  gdscript: "gd",
  perl: "pl",
};
export function sources(answer: string) {
  if (
    /^\s*(?:<!doctype\s+html\b|<html\b)/i.test(answer) &&
    /<\/html>\s*$/i.test(answer)
  )
    answer = "\x60\x60\x60html\n" + answer + "\n\x60\x60\x60";
  const seen = new Set<string>(),
    files: File[] = [];
  for (const m of answer.matchAll(
    /^[ \t]{0,3}\x60{3}([\w.]+)(?:[ \t]+(?:filename=)?([\w.-]+))?[ \t]*\r?\n([\s\S]*?)^[ \t]{0,3}\x60{3}[ \t]*\r?$/gm,
  )) {
    const tag = m[1].toLowerCase().endsWith(".html")
        ? "html"
        : m[1].toLowerCase(),
      ext = Object.hasOwn(types, tag) ? types[tag] : undefined;
    if (!ext || !m[3].trim() || files.length >= 20) continue;
    const base =
      m[2]?.toLowerCase().endsWith("." + ext) &&
      /^[a-z0-9_-]+\.[a-z0-9]+$/i.test(m[2])
        ? m[2].split(".")[0]
        : ext === "html"
          ? "index"
          : ext === "css"
            ? "style"
            : ext === "js"
              ? "script"
              : "main";
    let name = base + "." + ext,
      i = 1;
    while (seen.has(name.toLowerCase())) name = base + "-" + ++i + "." + ext;
    seen.add(name.toLowerCase());
    files.push(
      new File([m[3]], name, {
        type:
          ext === "html"
            ? "text/html"
            : ext === "js"
              ? "text/javascript"
              : ext === "css"
                ? "text/css"
                : "text/plain",
      }),
    );
  }
  return files;
}
export function ticker(msgs: Message[]) {
  for (const m of msgs.slice(-8).reverse()) {
    if (m.role !== "user") continue;
    const s = m.text
      .toUpperCase()
      .match(
        /\b(BITCOIN|ETHEREUM|SOLANA|BTC|ETH|SOL|DOGE|XRP|ADA)(?:[-/]?USD)?\b/,
      );
    if (s)
      return (
        (
          { BITCOIN: "BTC", ETHEREUM: "ETH", SOLANA: "SOL" } as Record<
            string,
            string
          >
        )[s[1]] || s[1]
      );
    if (/\b[A-Z]{2,6}[-/]?(?:USD|USDT|JPY|GBP|EUR)\b|\bgold\b/i.test(m.text))
      break;
  }
  return "";
}
export function assess(raw: unknown, now: number) {
  if (!Array.isArray(raw)) throw Error("Invalid market response");
  const end = Math.floor(now / 300000) * 300 - 300;
  const prices = new Map<number, number>();
  for (const row of raw)
    if (Array.isArray(row) && Number.isFinite(row[4]) && row[4] > 0)
      prices.set(row[0], row[4]);
  const values = Array.from(
    { length: 21 },
    (_, i) => prices.get(end - i * 300) ?? NaN,
  );
  if (!values.every(Number.isFinite)) throw Error("Missing or stale candles");
  const mean = (i: number, n: number) =>
    values.slice(i, i + n).reduce((a, b) => a + b, 0) / n;
  const gap = mean(0, 5) - mean(0, 20),
    prev = mean(1, 5) - mean(1, 20);
  return {
    time: end + 300,
    price: values[0],
    side: gap > 0 && prev <= 0 ? "BUY" : gap < 0 && prev >= 0 ? "SELL" : "HOLD",
    trend: gap > 0 ? "above" : gap < 0 ? "below" : "equal to",
  };
}
export async function quote(pair: string, signal: AbortSignal) {
  if (!/^(BTC|ETH|SOL|DOGE|XRP|ADA)$/.test(pair))
    throw Error("Unsupported symbol");
  const response = await fetch(
    "https://api.exchange.coinbase.com/products/" +
      pair +
      "-USD/candles?granularity=300",
    {
      signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
      cache: "no-store",
      credentials: "omit",
    },
  );
  if (!response.ok) throw Error("Feed unavailable");
  return assess(await response.json(), Date.now());
}
export function describe(pair: string, q: ReturnType<typeof assess>) {
  return (
    pair +
    "/USD · " +
    q.side +
    " · $" +
    q.price +
    " · " +
    new Date(q.time * 1000).toISOString().slice(0, 16).replace("T", " ") +
    " UTC\n\nCoinbase 5-minute close. The 5-bar average is " +
    q.trend +
    " the 20-bar average. BUY and SELL flag fresh crossovers only. This indicator can give false signals and places no orders."
  );
}
export function notifyFor(
  q: ReturnType<typeof assess>,
  seen: number,
  filter: string,
) {
  return (
    q.time > seen &&
    q.side !== "HOLD" &&
    (filter === "BOTH" || filter === q.side)
  );
}
export function reminder(text: string) {
  const match = text.match(
    /\b(?:remind me|reminder|alert me)\b.*?\bin\s+(\d{1,4})\s*(minutes?|mins?|hours?|hrs?)\b/i,
  );
  if (!match) return 0;
  const mins = Number(match[1]) * (/^h/i.test(match[2]) ? 60 : 1);
  return mins <= 1440 ? mins : 0;
}
