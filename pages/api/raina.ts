import type { NextApiRequest, NextApiResponse } from "next";
import { getCache } from "@vercel/functions";
import { createPublicKey, verify, randomUUID, createHash } from "node:crypto";
export const config = {
  api: { bodyParser: { sizeLimit: "96kb" } },
  maxDuration: 120,
};
const key = createPublicKey({
  key: Buffer.from(
    "MCowBQYDK2VwAyEAjB0ciK1Wx6uT5kZqpB1phpTnboJqSXlwZzPlpNpRrk0=",
    "base64",
  ),
  format: "der",
  type: "spki",
});
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Job = { id: string; body: unknown; until: number };
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  res.setHeader("Cache-Control", "private, no-store");
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.startsWith("application/json")
  )
    return res.status(405).end();
  const cache = getCache({ namespace: "raina-relay-v1" });
  const b = req.body || {};
  if (b.op) {
    const stamp = Number(b.at);
    if (
      !Number.isFinite(stamp) ||
      Math.abs(Date.now() - stamp) > 45000 ||
      !verify(
        null,
        Buffer.from(JSON.stringify(b)),
        key,
        Buffer.from(String(req.headers["x-worker"] || ""), "base64"),
      )
    )
      return res.status(403).end();
    if (
      b.op === "answer" &&
      typeof b.id === "string" &&
      typeof b.text === "string"
    ) {
      await cache.set("reply-" + b.id, { text: b.text }, { ttl: 120 });
      return res.json({ ok: true });
    }
    if (b.op !== "poll") return res.status(400).end();
    await cache.set("online", Date.now(), { ttl: 65 });
    for (let n = 0; n < 15 && !res.destroyed; n++) {
      const jobs = (await Promise.all(
        [0, 1, 2].map((i) => cache.get("slot" + i)),
      )) as (Job | null)[];
      const job = jobs
        .filter((j): j is Job => !!j && j.until > Date.now())
        .sort((a, b) => a.until - b.until)[0];
      if (job) {
        await cache.delete("slot" + jobs.indexOf(job));
        return res.json(job);
      }
      await wait(2500);
    }
    return res.json({});
  }
  if (
    !Array.isArray(b.messages) ||
    !b.messages.length ||
    b.messages.length > 20 ||
    b.messages.some(
      (m: any) =>
        !m ||
        !["user", "assistant"].includes(m.role) ||
        typeof m.content !== "string",
    )
  )
    return res.status(400).end();
  if (Date.now() - Number((await cache.get("online")) || 0) > 60000)
    return res.status(503).end();
  const client = createHash("sha256")
    .update(String(req.headers["x-real-ip"] || req.socket.remoteAddress))
    .digest("hex");
  if (await cache.get("busy-" + client)) return res.status(429).end();
  const slots = await Promise.all([0, 1, 2].map((i) => cache.get("slot" + i)));
  const empty = [0, 1, 2].filter((i) => !slots[i]);
  if (!empty.length) return res.status(429).end();
  const slot = "slot" + empty[Math.floor(Math.random() * empty.length)];
  const id = randomUUID();
  await cache.set("busy-" + client, id, { ttl: 3 });
  await cache.set(
    slot,
    { id, body: b, until: Date.now() + 45000 },
    { ttl: 45 },
  );
  for (let n = 0; n < 105 && !res.destroyed; n++) {
    await wait(950);
    const result = await cache.get("reply-" + id);
    if (result) {
      await cache.delete("reply-" + id);
      if ((await cache.get("busy-" + client)) === id)
        await cache.delete("busy-" + client);
      return res.json(result);
    }
  }
  return res.status(504).end();
}
