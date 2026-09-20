import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
    testDir: './e2e/hotpot',
    fullyParallel: true,
    workers: 2,
    timeout: 60_000,
    expect: { timeout: 10_000 },
    reporter: 'list',
    use: {
        baseURL: 'http://localhost:3004',
        screenshot: 'only-on-failure',
        trace: 'retain-on-failure',
        ...devices['Desktop Chrome'],
    },
    webServer: {
        command: 'pnpm --filter @dimensiondev/firefly-hotpot dev',
        url: 'http://localhost:3004/firefly-hotpot-iframe',
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
    },
});
