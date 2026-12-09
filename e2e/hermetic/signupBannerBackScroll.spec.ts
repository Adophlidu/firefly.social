import { expect, type Route, test } from '@playwright/test';

/**
 * Signed out, the docked signup banner pads the bottom of the content column once it shows. The banner
 * is keyed per page, so it mounts again when the visitor goes back; the pad must be there before the
 * browser restores the scroll position, or a position near the end of the page comes back too high.
 */

const WALLET = '0x1111111111111111111111111111111111111111';

const rows = Array.from({ length: 40 }, (_, index) => ({
    tx_key: `perps-${index}`,
    hash: `0xabc${index}`,
    owner: WALLET,
    wallet: WALLET,
    coin: 'BTC',
    side: 'long',
    dir: 'Open Long',
    action: 'Open',
    pos_before: '0',
    net_sz: '1',
    crossed: 1,
    total_sz: '1',
    avg_px: '62331',
    notional: String(1000 + index),
    leverage_setting: '10.00',
    fee: '0',
    closed_pnl: '0',
    fill_count: 1,
    order_count: 1,
    event_at: 1_700_000_000 - index,
    timestamp: String(1_700_000_000 - index),
    like_count: 0,
    is_like: false,
}));

test.use({ viewport: { width: 390, height: 844 } });

test('going back to the end of a page restores its scroll position', async ({ page }) => {
    const notStubbed = (route: Route) => route.fulfill({ status: 404, json: { code: 404, error: ['not stubbed'] } });
    const feed = (result: unknown[]) => (route: Route) => route.fulfill({ json: { code: 200, data: { result } } });
    await page.route('https://api.firefly.land/**', notStubbed);
    await page.route('https://api-dev.firefly.land/**', notStubbed);
    await page.route('**/v2/feed/discover/perps*', feed(rows));
    await page.route('**/v2/feed/discover/swaps*', feed([]));

    await page.goto('/trades');
    await expect(page.locator('[data-testid="perps-activity-summary"]').first()).toContainText('BTC');
    // The banner shows after the first scroll past 400px and pads the column.
    await page.evaluate(() => window.scrollTo(0, 1000));
    await expect.poll(() => page.locator('main').evaluate((main) => main.style.paddingBottom)).not.toBe('');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(500);
    const bottom = await page.evaluate(() => window.scrollY);
    expect(bottom).toBeGreaterThan(1000);

    // An in-app navigation: Next keeps /trades in a hidden <Activity>, and the banner goes away with it.
    await page.evaluate(() =>
        Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href^="/perpetuals/"]'))
            .find((link) => link.getClientRects().length > 0)
            ?.click(),
    );
    await expect(page).toHaveURL(/\/perpetuals\//);
    await page.waitForTimeout(1500);
    await page.goBack();
    await expect(page).toHaveURL(/\/trades$/);
    await expect
        .poll(() => page.evaluate(() => Math.round(window.scrollY)), { timeout: 5000 })
        .toBe(Math.round(bottom));
});
