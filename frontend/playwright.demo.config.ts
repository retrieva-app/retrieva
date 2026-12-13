import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright DEMO config — records a 1080p video of the full DORA workflow against the LIVE local
 * stack (localhost:3000 frontend → localhost:3007 backend → shared-infra: Anthropic via LiteLLM,
 * Azure embeddings, Langfuse tracing). NO mocks. Pre-req: `make retrieva-up` + `seedDemoTeam.ts`.
 *
 *   npm run demo:video        (then the .webm is in e2e/demo/output/; convert to mp4 via ffmpeg)
 */
export default defineConfig({
  testDir: './e2e/demo',
  testMatch: /\.demo\.spec\.ts$/,
  timeout: 25 * 60_000, // a real Anthropic + CrewAI assessment run takes minutes
  retries: 0,
  workers: 1,
  reporter: [['list']],
  outputDir: './e2e/demo/output',
  use: {
    baseURL: process.env.DEMO_BASE_URL || 'http://localhost:3000',
    viewport: { width: 1920, height: 1080 },
    video: { mode: 'on', size: { width: 1920, height: 1080 } },
    actionTimeout: 30_000,
    navigationTimeout: 45_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 } } },
  ],
  // No webServer — we record against the already-running local stack.
});
