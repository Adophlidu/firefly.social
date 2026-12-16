import { expect, type Page, test } from './fixtures';
import {
    PROFILE_WITH_WALLETS_EVM,
    PROFILE_WITH_WALLETS_SOLANA,
    PROFILE_WITH_WALLETS_UID,
} from './server-mock/fixtures.mjs';
import { requireServerMock } from './takes';

test.beforeEach(requireServerMock);

async function stubPortfolioEndpoints(page: Page) {
    await page.route('**/v1/wallet/portfolio/summary**', (route) =>
        route.fulfill({
            json: {
                code: 0,
                data: {
                    total: { value_usd: '264.05', pnl_24h: '-10.12', pnl_24h_pct: '-0.0369' },
                    tokens: { value_usd: '220.21', pnl_24h: '-3.44', pnl_24h_pct: '-0.0154' },
                    predictions: { value_usd: '14.54', pnl_24h: '0', pnl_24h_pct: '0' },
                    perps: { value_usd: '29.30', pnl_24h: '-1.33', pnl_24h_pct: '-0.0435' },
                },
            },
        }),
    );
    await page.route('**/v1/wallet/portfolio/chart**', (route) =>
        route.fulfill({
            json: { code: 0, data: { points: [] } },
        }),
    );
}

test('shows the unframed gradient Solana icon in the Firefly profile wallet addresses hover card', async ({ page }) => {
    await stubPortfolioEndpoints(page);
    const response = await page.goto(`/profile/firefly/${PROFILE_WITH_WALLETS_UID}`);
    expect(response?.status()).toBe(200);

    const trigger = page.getByRole('button', { name: 'Wallet addresses' });
    await expect(trigger).toBeVisible();

    const popover = page.locator('[data-tippy-root] .tippy-box[data-state="visible"]').first();
    await expect(async () => {
        await page.mouse.move(0, 0);
        await trigger.hover();
        await expect(popover).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 15_000 });
    await expect(popover.locator(`[title="${PROFILE_WITH_WALLETS_EVM}"]`)).toBeVisible();

    const solanaRow = popover.locator(`[title="${PROFILE_WITH_WALLETS_SOLANA}"]`).locator('..');
    await expect(solanaRow).toBeVisible();

    const icon = await solanaRow
        .locator('svg')
        .first()
        .evaluate((svg) => {
            const gradient = svg.querySelector('linearGradient');
            const stops = [...(gradient?.querySelectorAll('stop') ?? [])].map((stop) =>
                stop.getAttribute('stop-color')?.toUpperCase(),
            );
            const paths = [...svg.querySelectorAll('path')].map((path) => path.getAttribute('fill'));
            const rect = svg.getBoundingClientRect();
            return {
                width: Math.round(rect.width),
                height: Math.round(rect.height),
                hasBackgroundShape: svg.querySelector('circle, rect') !== null,
                gradientId: gradient?.id ?? null,
                stops,
                paths,
            };
        });

    expect(icon.width).toBe(20);
    expect(icon.height).toBe(20);
    expect(icon.hasBackgroundShape).toBe(false);
    expect(icon.gradientId).toBeTruthy();
    expect(icon.stops).toEqual(['#00FFA3', '#DC1FFF']);
    expect(icon.paths).toEqual([`url(#${icon.gradientId})`, `url(#${icon.gradientId})`, `url(#${icon.gradientId})`]);
});
