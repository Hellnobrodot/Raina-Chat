import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";

// The key is shared by all server functions from this build, never by the browser.
writeFileSync(
  "app/login/session-key.js",
  'export default "' + randomBytes(32).toString("hex") + '";\n',
  { mode: 0o600 },
);
