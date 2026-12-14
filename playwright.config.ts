import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const PORT = 3200;
const PGLITE_DIR = path.join(__dirname, "e2e", ".data", "pglite");

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm build && node --import tsx e2e/seed.ts && pnpm start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 240_000,
    reuseExistingServer: false,
    env: {
      PGLITE_DIR,
      // El día de la entrega, una hora antes: habilita /entrega en el servidor.
      EVENT_NOW_OVERRIDE: "2027-01-10T13:00:00+01:00",
    },
  },
});
