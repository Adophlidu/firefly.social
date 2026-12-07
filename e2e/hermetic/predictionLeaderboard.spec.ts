import type { Page, Route } from '@playwright/test';

import { expect, test } from './fixtures';

const MY_ADDRESS = '0x5899e801ab9f461dfb21ffc018ed551484c1652e';
const UNNAMED_ADDRESS = '0x2c335066fe58fe9237c3d3dc7b275c2a034a0563';

const PNL_ITEMS = [
    { polymarketUserName: 'Theo4', proxy: `0x${'1'.repeat(40)}`, pnl: '22053933.75', volume: '43013258.51' },
    {
        polymarketUserName: `${UNNAMED_ADDRESS}-1759935795465`,
        proxy: UNNAMED_ADDRESS,
        pnl: '8528381',
        volume: '1575777861',
    },
];
const VOLUME_ITEMS = [
    { polymarketUserName: 'swisstony', proxy: `0x${'2'.repeat(40)}`, pnl: '18482390', volume: '1850584673' },
    { polymarketUserName: 'suntori', proxy: `0x${'3'.repeat(40)}`, pnl: '-11830554', volume: '806618029' },
];

/** Cross-origin stub: answers the preflight and echoes the origin so the credentialed fetch is allowed. */
async function fulfillCors(route: Route, json: unknown) {
    const origin = route.request().headers().origin ?? '*';
    const headers = {
        'access-control-allow-origin': origin,
        'access-control-allow-credentials': 'true',
        'access-control-allow-headers': '*',
        'access-control-allow-methods': 'GET,POST,OPTIONS',
    };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    return route.fulfill({ headers, json });
}

async function stubLeaderboard(page: Page, { volumeGate }: { volumeGate?: Promise<void> } = {}) {
    // Any other backend call would answer 401 to the fake token and swap the page for the signed-out boundary.
    await page.route(/\/\/api(-dev)?\.firefly\.land\//, (route) => route.abort());
    await page.route('**/v1/polymarket/rank', async (route) => {
        const isVolume = route.request().postDataJSON()?.order === 'volume';
        if (isVolume) await volumeGate;
        const items = isVolume ? VOLUME_ITEMS : PNL_ITEMS;
        await fulfillCors(route, {
            code: 0,
            data: { result: items.map((item) => ({ ...item, owner: item.proxy, wallet: '' })) },
        });
    });
    await page.route('**/polymarket/v1/polymarket/getAccount', (route) =>
        fulfillCors(route, { code: 0, data: { address: MY_ADDRESS, proxyAddress: MY_ADDRESS } }),
    );
    await page.route('**/v2/leaderboard?*', (route) =>
        fulfillCors(route, {
            data: {
                user_id: MY_ADDRESS,
                pnl: -312,
                volume: 76_241,
                rank_pnl: 12_345,
                rank_volume: 646,
                user_name: 'me',
            },
        }),
    );
}

test('switching the sort keeps the old rows until the new ranking loads, and lands in the URL', async ({ page }) => {
    let openGate = () => {};
    const volumeGate = new Promise<void>((resolve) => {
        openGate = resolve;
    });
    await stubLeaderboard(page, { volumeGate });
    // The first ranking is fetched on the server, past the stubs, so only its presence is asserted.
    await page.goto('/predictions/leaderboard', { waitUntil: 'domcontentloaded' });

    const sort = page.getByRole('group', { name: 'Sort by' });
    const volume = sort.getByRole('button', { name: 'Volume' });
    await expect(sort.getByRole('button', { name: 'Profit/Loss' })).toHaveAttribute('aria-pressed', 'true');
    const firstRow = page.locator('[data-testid="virtuoso-item-list"] a').first();
    await expect(firstRow).toBeVisible({ timeout: 30_000 });
    const before = await firstRow.textContent();

    await volume.click();
    await expect(volume).toHaveAttribute('aria-pressed', 'true');
    await expect(firstRow).toHaveText(before!);

    openGate();
    await expect(firstRow).toContainText('swisstony');
    await expect(firstRow).toContainText('$1.85B');
    await expect(page).toHaveURL(/order=volume/);
});

test('the signed-in trader sees their own rank for the active sort', async ({ page }) => {
    await stubLeaderboard(page);
    await page.goto('/predictions/leaderboard', { waitUntil: 'domcontentloaded' });

    const myRow = page.getByRole('link').filter({ hasText: 'Your rank' });
    await expect(myRow).toContainText('12.3k', { timeout: 30_000 });
    await page.getByRole('group', { name: 'Sort by' }).getByRole('button', { name: 'Volume' }).click();
    await expect(myRow).toContainText('646');
});
