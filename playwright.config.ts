import { defineConfig } from "@playwright/test";

// End-to-end tests run the app in demo mode: NODE_ENV=test makes Next skip .env.local, so there is no
// NEXT_PUBLIC_API_URL, sign-in accepts the demo account and pages use built-in sample data. Nothing reaches the database.
const PORT = 3930;

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 2,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    { name: "public", testMatch: /(landing|auth|api)\.spec\.ts/ },
    { name: "app", testMatch: /(pages|features)\.spec\.ts/, dependencies: ["setup"], use: { storageState: "e2e/.auth/student.json" } },
  ],
  webServer: {
    command: `npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    env: { NODE_ENV: "test" },
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
