import type { Page, Route } from '@playwright/test';

import { expect, test } from './fixtures';

// #11852: no page may scroll sideways on a phone. 320px is the iPhone SE, 375px the common width.
const WIDTHS = [320, 375];

const ROUTES = [
    '/posts',
    '/predictions',
    '/activities',
    '/explore',
    '/notifications',
    '/bookmarks',
    '/search?q=firefly',
    '/events',
    '/settings',
    '/settings/notification-settings',
    '/settings/preference',
    '/no-such-page-for-overflow-check',
];

test.use({ hasTouch: true, isMobile: true });

/** The elements sticking out past the right edge, outermost first, for a readable failure. */
function findOverflow(page: Page) {
    return page.evaluate(() => {
        const width = document.documentElement.clientWidth;
        const offenders: string[] = [];
        for (const element of Array.from(document.body.querySelectorAll<HTMLElement>('*'))) {
            const box = element.getBoundingClientRect();
            if (box.width === 0 || box.right <= width + 1) continue;
            // Skip children of an offender we already listed, and anything inside a scroller.
            if (offenders.length && element.closest('[data-overflow-reported]')) continue;
            let scrollable = false;
            for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
                const overflowX = getComputedStyle(node).overflowX;
                if (overflowX === 'auto' || overflowX === 'scroll' || overflowX === 'hidden' || overflowX === 'clip') {
                    scrollable = true;
                    break;
                }
            }
            if (scrollable || getComputedStyle(element).position === 'fixed') continue;
            element.setAttribute('data-overflow-reported', '');
            const name = `${element.tagName.toLowerCase()}.${String(element.className).split(' ').slice(0, 4).join('.')}`;
            offenders.push(`${name} right=${Math.round(box.right)}`);
            if (offenders.length >= 5) break;
        }
        return { scrollWidth: document.documentElement.scrollWidth, width, offenders };
    });
}

for (const width of WIDTHS) {
    for (const route of ROUTES) {
        test(`${route} does not scroll sideways at ${width}px`, async ({ page }) => {
            await page.setViewportSize({ width, height: 800 });
            await page.goto(route, { waitUntil: 'domcontentloaded' });
            // Let data and fonts settle; overflow usually comes from loaded content.
            await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});

            const result = await findOverflow(page);
            expect(result.scrollWidth, result.offenders.join('\n')).toBeLessThanOrEqual(result.width);
        });
    }
}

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

// Wide content on purpose: long names, eight-figure PnL and volume (#11829 PG2).
const RANK_ITEMS = Array.from({ length: 6 }, (_, index) => ({
    owner: `0x${String(index).padStart(40, 'a')}`,
    wallet: `0x${String(index).padStart(40, 'b')}`,
    polymarketUserName: `averyveryverylongtradername${index}`,
    pnl: 12_345_678.9 * (index % 2 ? -1 : 1),
    pnl_rate: 1.2345,
    volume: 98_765_432.1,
    rank: index + 1,
}));

for (const width of WIDTHS) {
    test(`prediction leaderboard rows fit at ${width}px`, async ({ page }) => {
        await page.route('**/v1/polymarket/rank', (route) =>
            fulfillCors(route, { code: 0, data: { result: RANK_ITEMS } }),
        );
        await page.route('**/v1/polymarket/slugs/list', (route) => fulfillCors(route, { code: 0, data: [] }));
        await page.setViewportSize({ width, height: 800 });
        await page.goto('/predictions/leaderboard', { waitUntil: 'domcontentloaded' });
        // The first ranking is fetched on the server, past the stub; another period is fetched by the browser.
        await expect(page.locator('[data-testid="virtuoso-item-list"] a').first()).toBeVisible({ timeout: 30_000 });
        await page.getByText('Week', { exact: true }).click();
        await expect(page.getByText('averyveryverylongtradername0').first()).toBeVisible({ timeout: 30_000 });

        const result = await findOverflow(page);
        expect(result.scrollWidth, result.offenders.join('\n')).toBeLessThanOrEqual(result.width);
    });
}
