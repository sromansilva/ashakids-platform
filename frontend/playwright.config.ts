import { defineConfig, devices } from "@playwright/test";

const rawBaseURL = process.env.E2E_BASE_URL || "http://127.0.0.1:5174";

function validateLoopbackBaseURL(value: string): string {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`E2E_BASE_URL inválido ("${value}"): este suite solo admite loopback (localhost, 127.0.0.1 o ::1).`);
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== "localhost" && host !== "127.0.0.1" && host !== "::1" && host !== "[::1]") {
    throw new Error(
      `E2E_BASE_URL no permitido ("${parsed.hostname}"): este suite solo admite loopback (localhost, 127.0.0.1 o ::1).`,
    );
  }

  return value;
}

const baseURL = validateLoopbackBaseURL(rawBaseURL);
const startServer = process.env.E2E_START_SERVER === "true";

export default defineConfig({
  testDir: "../tests/e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [["list"], ["html", { outputFolder: "../qa/reports/playwright", open: "never" }]],
  use: {
    baseURL,
    ignoreHTTPSErrors: true,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  ...(startServer
    ? {
        webServer: {
          command: "npm run dev -- --host 127.0.0.1",
          url: baseURL,
          reuseExistingServer: !process.env.CI,
          timeout: 120_000,
        },
      }
    : {}),
});
