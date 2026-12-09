import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  use: {
    baseURL: "http://localhost:5173",
    trace: "on-first-retry",
  },
  projects: [
    ...[
      { name: "Desktop Chrome (1440x900)", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
      { name: "Tablet (768x1024)", use: { ...devices["iPad (gen 7)"], viewport: { width: 768, height: 1024 } } },
      { name: "Mobile Chrome (375x667)", use: { ...devices["iPhone SE"], viewport: { width: 375, height: 667 } } },
    ].flatMap((projeto) => [
      { ...projeto, name: `${projeto.name} público`, testIgnore: /admin-.*\.spec\.ts/ },
      { ...projeto, name: `${projeto.name} admin`, testMatch: /admin-.*\.spec\.ts/, use: { ...projeto.use, baseURL: "http://localhost:5174" } },
    ]),
  ],
  webServer: [
    { command: "npm run dev", url: "http://localhost:5173", reuseExistingServer: !process.env.CI },
    { command: "npm run dev:admin", url: "http://localhost:5174/admin", reuseExistingServer: !process.env.CI },
  ],
});
