import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir:"./tests/studio-e2e",
  timeout:30_000,
  use:{baseURL:"http://127.0.0.1:3100"},
  webServer:{command:"tsx scripts/studio-e2e-server.ts",url:"http://127.0.0.1:3100/studio",reuseExistingServer:false,timeout:120_000},
});
