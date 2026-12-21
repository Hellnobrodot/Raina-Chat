import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";

// Next loads the config in multiple workers. Give all of them the same release ID.
const build = randomUUID();
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
if (process.env.VERCEL)
  writeFileSync("public/release.json", JSON.stringify({ build }));
const result = spawnSync(process.execPath, [next, "build", "--webpack"], {
  stdio: "inherit",
  env: { ...process.env, NEXT_PUBLIC_RAINA_BUILD: build },
});
if (result.status !== 0) process.exit(result.status ?? 1);
if (!process.env.VERCEL)
  writeFileSync("out/release.json", JSON.stringify({ build }));
