import "./session.mjs";
// Normalize dev-server flags passed by static preview hosts.
import { spawn } from "node:child_process";
const args = process.argv
  .slice(2)
  .filter((flag) => flag !== "--strictPort")
  .map((flag) => (flag === "--host" ? "--hostname" : flag));
const proc = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "dev", "--webpack", ...args],
  { stdio: "inherit" },
);
proc.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGTERM", "SIGINT"])
  process.on(signal, () => proc.kill(signal));
