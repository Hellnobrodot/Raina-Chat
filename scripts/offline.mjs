// The Android WebView hosts a standalone, local-only chat with no Next server.
// Build it separately so the web build always enforces its session check.
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

const dir = mkdtempSync(".offline-");
try {
  for (const entry of [
    "components",
    "lib",
    "public",
    "package.json",
    "tsconfig.json",
    "postcss.config.mjs",
    "app/globals.css",
    "app/aether.css",
    "app/layout.tsx",
    "app/icon.svg",
    "app/apple-icon.png",
  ])
    cpSync(entry, join(dir, entry), { recursive: true });
  cpSync("app/chat/Workspace.tsx", join(dir, "app/page.tsx"));
  mkdirSync(join(dir, "app/login"));
  writeFileSync(
    join(dir, "app/login/actions.ts"),
    "export function logout() {}\n",
  );
  writeFileSync(
    join(dir, "next.config.mjs"),
    'export default {output:"export",images:{unoptimized:true},experimental:{cpus:3}};',
  );
  const build = randomUUID();
  writeFileSync(join(dir, "public/release.json"), JSON.stringify({ build }));
  const result = spawnSync(
    process.execPath,
    ["../node_modules/next/dist/bin/next", "build", "--webpack"],
    {
      cwd: dir,
      stdio: "inherit",
      env: {
        ...process.env,
        NEXT_PUBLIC_OFFLINE_APP: "1",
        NEXT_PUBLIC_RAINA_BUILD: build,
      },
    },
  );
  if (result.status !== 0) throw Error("Offline build failed");
  rmSync("out", { recursive: true, force: true });
  renameSync(join(dir, "out"), "out");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
