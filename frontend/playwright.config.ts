import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  workers: 1,
  fullyParallel: false,
  timeout: 45000,
  use: {
    locale: "es-ES",
    baseURL: process.env.DELIVERY_URL || "http://127.0.0.1:5192",
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
  },
  reporter: "list",
});
