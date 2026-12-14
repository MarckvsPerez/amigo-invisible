import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const PORT = 3200;
const PGLITE_DIR = path.join(__dirname, "e2e", ".data", "pglite");

// Los e2e escriben datos (vínculos, sorteo, entrega): solo contra la PGlite local, nunca contra
// una base remota. Si la shell trae DATABASE_URL, mejor no arrancar.
if (process.env.DATABASE_URL) {
  throw new Error("pnpm e2e no se ejecuta con DATABASE_URL definido: usa solo la PGlite local de e2e/.data.");
}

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
      // Next carga los .env del proyecto (.env, .env.local…) pero no pisa una variable que ya
      // existe, aunque esté vacía: así un DATABASE_URL de producción en .env no llega a los e2e.
      DATABASE_URL: "",
      // El día de la entrega, una hora antes: habilita /entrega en el servidor.
      EVENT_NOW_OVERRIDE: "2027-01-10T13:00:00+01:00",
    },
  },
});
