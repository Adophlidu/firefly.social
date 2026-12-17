import type { Page, Route } from '@playwright/test';

import { expect, test } from './fixtures';

const MOBILE_VIEWPORT = { width: 390, height: 844 };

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

function makeUsers(count: number) {
    return Array.from({ length: count }, (_, index) => ({
        farcaster: [
            {
                platform: 'farcaster',
                platform_id: String(19_000 + index),
                handle: `sticky-user-${index}`,
                name: `Sticky User ${index}`,
                hit: true,
                score: count - index,
            },
        ],
    }));
}

function makeSportsGames(count: number) {
    return Array.from({ length: count }, (_, index) => ({
        id: String(9_900_000 + index),
        slug: `sticky-match-${index}`,
        title: `Alpha ${index} vs. Beta ${index}`,
        active: true,
        closed: false,
        live: true,
        ended: false,
        volume: 100_000 + index * 1000,
        leagueName: 'NBA',
        leagueId: 'nba',
        sportId: 'basketball',
        period_show: 'Q2 - 5:00',
        score_show: [{ score: [50 + index, 48 + index], memo: '' }],
        markets: [
            {
                id: String(9_950_000 + index),
                slug: `sticky-match-${index}`,
                question: `Alpha ${index} vs. Beta ${index}`,
                sportsMarketType: 'moneyline',
                outcomes: JSON.stringify([`Alpha ${index}`, `Beta ${index}`]),
                outcomePrices: JSON.stringify(['0.55', '0.45']),
                clobTokenIds: JSON.stringify([`${index}1`, `${index}2`]),
                active: true,
                closed: false,
            },
        ],
    }));
}

async function readTabsState(page: Page) {
    return page.evaluate(() => {
        const nav = Array.from(document.querySelectorAll<HTMLElement>('main nav[aria-label="Tabs"]')).find(
            (element) => {
                const rect = element.getBoundingClientRect();
                return rect.width > 0 && rect.height > 0;
            },
        );
        if (!nav) return null;
        const rect = nav.getBoundingClientRect();
        const header = document.querySelector<HTMLElement>('main header');
        const headerRect = header?.getBoundingClientRect() ?? null;
        const cx = Math.round(rect.left + rect.width / 2);
        const cy = Math.round(rect.top + rect.height / 2);
        const hit = cy >= 0 && cy < window.innerHeight ? document.elementFromPoint(cx, cy) : null;
        return {
            scrollY: Math.round(window.scrollY),
            collapsed: document.documentElement.hasAttribute('data-mobile-header-collapsed'),
            headerBottom: headerRect ? Math.round(headerRect.bottom) : null,
            top: Math.round(rect.top),
            bottom: Math.round(rect.bottom),
            hitInsideNav: !!hit && nav.contains(hit),
        };
    });
}

async function scrollToAndSettle(page: Page, y: number) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
    await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(y);
}

test.describe('FW-531 mobile sticky top tabs', () => {
    test('keeps search tabs pinned on mobile scroll down/up and aligned on desktop', async ({ page }) => {
        await page.route(/\/\/api(-dev)?\.firefly\.land\//, (route) => route.abort());
        await page.route(/^https:\/\/[^/]*(bsky|lens)[^/]*\//, (route) => route.abort());
        await page.route('**/v2/search/identity*', (route) => {
            const cursor = new URL(route.request().url()).searchParams.get('cursor');
            return fulfillCors(route, { code: 200, data: { list: cursor ? [] : makeUsers(40), cursor: 0, size: 0 } });
        });

        await page.setViewportSize(MOBILE_VIEWPORT);
        await page.goto('/explore', { waitUntil: 'domcontentloaded' });

        await expect(async () => {
            const searchButton = page.locator('main header').getByRole('button', { name: 'Search' });
            if (await searchButton.isVisible()) await searchButton.click();
            const input = page.locator('main header input').first();
            await expect(input).toBeVisible({ timeout: 2000 });
            await input.fill('sticky');
            await input.press('Enter');
            await expect.poll(() => new URL(page.url()).searchParams.get('q'), { timeout: 10_000 }).toBe('sticky');
        }).toPass({ timeout: 45_000 });

        await page.getByRole('link', { name: 'Users', exact: true }).filter({ visible: true }).first().click();
        await expect.poll(() => new URL(page.url()).pathname).toBe('/search/users');
        await expect(page.getByText('@sticky-user-0', { exact: true }).first()).toBeVisible({ timeout: 20_000 });

        await scrollToAndSettle(page, 700);
        await expect.poll(() => readTabsState(page)).toMatchObject({ collapsed: true, hitInsideNav: true });
        await expect.poll(async () => Math.abs((await readTabsState(page))?.top ?? 999)).toBeLessThanOrEqual(1);

        await scrollToAndSettle(page, 300);
        await expect.poll(() => readTabsState(page)).toMatchObject({ collapsed: false, hitInsideNav: true });
        await expect.poll(async () => (await readTabsState(page))?.top ?? 0).toBeGreaterThanOrEqual(53);

        await page.setViewportSize({ width: 1280, height: 800 });
        await scrollToAndSettle(page, 600);
        await expect.poll(async () => (await readTabsState(page))?.top ?? 0).toBe(57);
    });

    test('keeps prediction category tabs below the mobile header when scrolling back up', async ({ page }) => {
        const slugs = [
            { slug: 'trending', label: 'Trending', icon_day: '', icon_night: '', sub_slug: [] },
            {
                slug: 'sports',
                label: 'Sports',
                icon_day: '',
                icon_night: '',
                sub_slug: [{ slug: 'live', label: 'Live', icon_day: '', icon_night: '', sub_slug: [], type: '' }],
            },
            { slug: 'crypto', label: 'Crypto', icon_day: '', icon_night: '', sub_slug: [] },
        ];
        const games = makeSportsGames(16);

        await page.route(/\/\/api(-dev)?\.firefly\.land\//, (route) => route.abort());
        await page.route('**/v1/polymarket/slugs/list*', (route) => fulfillCors(route, { code: 0, data: slugs }));
        await page.route('**/v1/polymarket/sports/list*', (route) =>
            fulfillCors(route, {
                code: 0,
                data: {
                    timezone: 'UTC',
                    live: games,
                    today: [],
                    tomorrow: [],
                    afterTomorrow: [],
                    afterThreeDays: [],
                    closed: [],
                },
            }),
        );
        await page.route('**/v1/polymarket/events*', (route) =>
            fulfillCors(route, { code: 0, data: { list: [], next_cursor: '' } }),
        );
        await page.route('**/v1/polymarket/event/list*', (route) =>
            fulfillCors(route, { code: 0, data: { list: [], next_cursor: '' } }),
        );

        await page.setViewportSize(MOBILE_VIEWPORT);
        await page.goto('/predictions/category/sports/live', { waitUntil: 'domcontentloaded' });
        await expect(page.getByText('Alpha 0', { exact: true }).first()).toBeVisible({ timeout: 30_000 });

        await scrollToAndSettle(page, 800);
        await expect.poll(() => readTabsState(page)).toMatchObject({ collapsed: true, hitInsideNav: true });
        await expect.poll(async () => Math.abs((await readTabsState(page))?.top ?? 999)).toBeLessThanOrEqual(1);

        await scrollToAndSettle(page, 300);
        await expect.poll(() => readTabsState(page)).toMatchObject({ collapsed: false, hitInsideNav: true });
        await expect.poll(async () => (await readTabsState(page))?.top ?? 0).toBeGreaterThanOrEqual(53);
    });

    test('reserves the 54px mobile header slot before hydration so top content never leaks through', async ({
        page,
    }) => {
        // Return empty JS chunks so SSR markup renders without hydrating NavigatorBar.
        await page.route('**/_next/static/chunks/*.js*', (route) =>
            route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }),
        );

        await page.setViewportSize(MOBILE_VIEWPORT);
        await page.goto('/predictions/category/trending', { waitUntil: 'load' });
        const mobileState = await page.evaluate(() => {
            const contentHeader = document.querySelector<HTMLElement>('main > div.sticky.top-0.z-40');
            const rect = contentHeader?.getBoundingClientRect() ?? null;
            const hit = document.elementFromPoint(195, 27);
            return {
                hasHeader: !!document.querySelector('main header'),
                height: rect ? Math.round(rect.height) : 0,
                coversTopBand: !!contentHeader && !!hit && contentHeader.contains(hit),
            };
        });
        expect(mobileState).toEqual({ hasHeader: false, height: 54, coversTopBand: true });

        await page.setViewportSize({ width: 1280, height: 800 });
        const desktopHeight = await page.evaluate(
            () =>
                document.querySelector<HTMLElement>('main > div.sticky.top-0.z-40')?.getBoundingClientRect().height ??
                0,
        );
        expect(Math.round(desktopHeight)).toBe(0);
    });
});
