import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  use: {
    baseURL: "http://localhost:3060",
    viewport: { width: 1366, height: 900 },
  },
  webServer: {
    command: "npm start -- -l 3060",
    url: "http://localhost:3060",
    timeout: 60000,
  },
});
