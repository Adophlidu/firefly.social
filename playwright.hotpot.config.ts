import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
    testDir: './e2e/hotpot',
    fullyParallel: true,
    workers: 2,
    timeout: 60_000,
    expect: { timeout: 10_000 },
    reporter: 'list',
    use: {
        baseURL: 'http://localhost:3008',
        screenshot: 'only-on-failure',
        trace: 'retain-on-failure',
        ...devices['Desktop Chrome'],
    },
    webServer: {
        command: 'pnpm --filter @dimensiondev/firefly-campaigns dev',
        url: 'http://localhost:3008/campaigns-iframe/hotpot',
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
    },
});
