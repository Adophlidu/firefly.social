import type { Page, Route } from '@playwright/test';

import { expect, test } from './fixtures';

const SOLID_MIN_LOGO =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" fill="#4F2683"/><text x="32" y="40" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="22" fill="#FFC62F">MIN</text></svg>',
    );

const SOLID_NE_LOGO =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" fill="#002244"/><text x="32" y="40" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="24" fill="#C60C30">NE</text></svg>',
    );

const DARK_OT2_LOGO =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 32 32"><path fill="#000000" d="M16 2 28 16 16 30 4 16Z"/><circle cx="16" cy="16" r="3" fill="#ef4444"/></svg>',
    );

const LIGHT_1W_LOGO =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 32 32"><text x="16" y="21" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="14" fill="#ffffff">1W</text></svg>',
    );

const SPORT_ICON_DATA_URI =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18"><circle cx="9" cy="9" r="7" fill="none" stroke="#ffffff" stroke-width="1.5"/></svg>',
    );

const STUB_SLUGS = [
    { slug: 'trending', label: 'Trending', icon_day: '', icon_night: '', sub_slug: [] },
    { slug: 'new', label: 'New', icon_day: '', icon_night: '', sub_slug: [] },
    {
        slug: 'esports',
        label: 'Esports',
        icon_day: SPORT_ICON_DATA_URI,
        icon_night: SPORT_ICON_DATA_URI,
        sub_slug: [
            {
                slug: 'live',
                label: 'Live',
                icon_day: 'https://media.firefly.land/polymarket/live-x4.png',
                icon_night: 'https://media.firefly.land/polymarket/live-x4.png',
                sub_slug: [],
                type: '',
            },
        ],
    },
    {
        slug: 'sports',
        label: 'Sports',
        icon_day: '',
        icon_night: '',
        sub_slug: [
            {
                slug: 'live',
                label: 'Live',
                icon_day: 'https://media.firefly.land/polymarket/live-x4.png',
                icon_night: 'https://media.firefly.land/polymarket/live-x4.png',
                sub_slug: [],
                type: '',
            },
            {
                slug: 'basketball',
                label: 'Basketball',
                icon_day: SPORT_ICON_DATA_URI,
                icon_night: SPORT_ICON_DATA_URI,
                sub_slug: [{ slug: 'nba', label: 'NBA', icon_day: '', icon_night: '', sub_slug: [], type: 'league' }],
                type: 'sport',
            },
            {
                slug: 'soccer',
                label: 'Soccer',
                icon_day: SPORT_ICON_DATA_URI,
                icon_night: SPORT_ICON_DATA_URI,
                sub_slug: [{ slug: 'epl', label: 'EPL', icon_day: '', icon_night: '', sub_slug: [], type: 'league' }],
                type: 'sport',
            },
            {
                slug: 'football',
                label: 'Football',
                icon_day: SPORT_ICON_DATA_URI,
                icon_night: SPORT_ICON_DATA_URI,
                sub_slug: [{ slug: 'nfl', label: 'NFL', icon_day: '', icon_night: '', sub_slug: [], type: 'league' }],
                type: 'sport',
            },
            {
                slug: 'hockey',
                label: 'Hockey',
                icon_day: SPORT_ICON_DATA_URI,
                icon_night: SPORT_ICON_DATA_URI,
                sub_slug: [{ slug: 'nhl', label: 'NHL', icon_day: '', icon_night: '', sub_slug: [], type: 'league' }],
                type: 'sport',
            },
        ],
    },
    { slug: 'politics', label: 'Politics', icon_day: '', icon_night: '', sub_slug: [] },
    { slug: 'crypto', label: 'Crypto', icon_day: '', icon_night: '', sub_slug: [] },
    { slug: 'iran', label: 'Iran', icon_day: '', icon_night: '', sub_slug: [] },
    { slug: 'finance', label: 'Finance', icon_day: '', icon_night: '', sub_slug: [] },
    { slug: 'geopolitics', label: 'Geopolitics', icon_day: '', icon_night: '', sub_slug: [] },
    { slug: 'tech', label: 'Tech', icon_day: '', icon_night: '', sub_slug: [] },
    { slug: 'economy', label: 'Economy', icon_day: '', icon_night: '', sub_slug: [] },
];

const STUB_SPORTS_LIST = {
    timezone: 'UTC',
    live: [
        {
            id: '9984711',
            slug: 'nfl-min-ne-2026-12-10',
            title: 'Vikings vs. Patriots',
            active: true,
            closed: false,
            live: true,
            ended: false,
            volume: 3_200_000,
            leagueName: 'NFL',
            leagueId: 'nfl',
            sportId: 'nfl',
            period_show: 'Q3 - 3:33',
            score_show: [{ score: [7, 3], memo: '' }],
            markets: [
                {
                    id: '998471101',
                    slug: 'nfl-min-ne-2026-12-10',
                    question: 'Vikings vs. Patriots',
                    sportsMarketType: 'moneyline',
                    outcomes: JSON.stringify(['Vikings', 'Patriots']),
                    outcomePrices: JSON.stringify(['0.65', '0.35']),
                    clobTokenIds: JSON.stringify(['101', '102']),
                    active: true,
                    closed: false,
                    teams: [
                        {
                            name: 'Vikings',
                            abbreviation: 'MIN',
                            record: '9-3-0',
                            logo: SOLID_MIN_LOGO,
                            color: '#4F2683',
                        },
                        {
                            name: 'Patriots',
                            abbreviation: 'NE',
                            record: '7-5-0',
                            logo: SOLID_NE_LOGO,
                            color: '#002244',
                        },
                    ],
                },
            ],
        },
        {
            id: '9984712',
            slug: 'cs2-ot2-1win-2026-12-10',
            title: 'OT2 vs. 1WIN',
            active: true,
            closed: false,
            live: true,
            ended: false,
            volume: 420_000,
            leagueName: 'CS2',
            leagueId: 'cs2',
            sportId: 'cs2',
            period_show: 'Map 2',
            score_show: [{ score: [1, 0], memo: '' }],
            markets: [
                {
                    id: '998471201',
                    slug: 'cs2-ot2-1win-2026-12-10',
                    question: 'OT2 vs. 1WIN',
                    sportsMarketType: 'moneyline',
                    outcomes: JSON.stringify(['OT2', '1WIN']),
                    outcomePrices: JSON.stringify(['0.54', '0.46']),
                    clobTokenIds: JSON.stringify(['201', '202']),
                    active: true,
                    closed: false,
                    teams: [
                        {
                            name: 'OT2',
                            abbreviation: 'OT2',
                            logo: DARK_OT2_LOGO,
                            color: '#111111',
                        },
                        {
                            name: '1WIN',
                            abbreviation: '1W',
                            logo: LIGHT_1W_LOGO,
                            color: '#2563EB',
                        },
                    ],
                },
            ],
        },
    ],
    today: [],
    tomorrow: [],
    afterTomorrow: [],
    afterThreeDays: [],
    closed: [],
};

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

async function stubPredictionsBackend(page: Page) {
    await page.route(/\/\/api(-dev)?\.firefly\.land\//, (route) => route.abort());
    await page.route('**/v1/polymarket/slugs/list*', (route) => fulfillCors(route, { code: 0, data: STUB_SLUGS }));
    await page.route('**/v1/polymarket/sports/list*', (route) =>
        fulfillCors(route, { code: 0, data: STUB_SPORTS_LIST }),
    );
    await page.route('**/v1/polymarket/events*', (route) =>
        fulfillCors(route, { code: 0, data: { list: [], next_cursor: '' } }),
    );
    await page.route('**/v1/polymarket/event/list*', (route) =>
        fulfillCors(route, { code: 0, data: { list: [], next_cursor: '' } }),
    );
}

test.use({ colorScheme: 'dark' });

test('FW-8471: Predictions Sports Live fixes logo framing, live icon, primary tabs, and secondary pill radii', async ({
    page,
}) => {
    const deadLiveIconRequests: string[] = [];
    page.on('request', (req) => {
        if (req.url().includes('live-x4.png')) deadLiveIconRequests.push(req.url());
    });

    await stubPredictionsBackend(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/predictions/category/sports/live', { waitUntil: 'domcontentloaded' });

    const primaryNav = page.locator('nav[aria-label="Tabs"]').first();
    await expect(primaryNav.getByRole('link', { name: 'Sports', exact: true })).toHaveAttribute(
        'aria-current',
        'page',
        { timeout: 30_000 },
    );

    // Wait for Sports Live card to render from our stubbed POST /v1/polymarket/sports/list.
    await expect(page.getByText('Vikings', { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('Patriots', { exact: true })).toBeVisible();

    // 1. Primary tabs: no tabs hidden by `data-clipped` / opacity-0 when a middle tab is selected.
    const clippedTabCount = await primaryNav.locator('[data-clipped]').count();
    expect(clippedTabCount).toBe(0);
    const hiddenPrimaryTabOpacities = await primaryNav
        .locator('a')
        .evaluateAll((links) =>
            links.map((el) => Number.parseFloat(getComputedStyle(el).opacity)).filter((opacity) => opacity < 1),
        );
    expect(hiddenPrimaryTabOpacities).toEqual([]);

    // 2. Live secondary chip: renders local PlayCircleIcon SVG instead of broken live-x4.png.
    const liveChip = page.locator('[data-prediction-category-scroll-key="live"]').first();
    await expect(liveChip).toBeVisible();
    await expect(liveChip.locator('svg')).toHaveCount(1);
    await expect(liveChip.locator('img')).toHaveCount(0);
    expect(deadLiveIconRequests).toEqual([]);

    // 3. Secondary dropdown chips share the same pill border-radius as Live (not 4px `rounded`),
    //    both closed and while open.
    const basketballTrigger = page.locator('[data-prediction-category-scroll-key="basketball"] button').first();
    await expect(basketballTrigger).toBeVisible();
    const [liveRadius, basketballRadius] = await Promise.all([
        liveChip.evaluate((el) => getComputedStyle(el).borderTopLeftRadius),
        basketballTrigger.evaluate((el) => getComputedStyle(el).borderTopLeftRadius),
    ]);
    expect(liveRadius).toBe('20px');
    expect(basketballRadius).toBe(liveRadius);

    await basketballTrigger.click();
    await expect(page.getByRole('link', { name: 'NBA', exact: true })).toBeVisible();
    const openBasketballRadius = await basketballTrigger.evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
    expect(openBasketballRadius).toBe(liveRadius);
    await page.keyboard.press('Escape');

    // 4. Team logos in dark mode: keep the dark-mode white backdrop (`dark:bg-white`) with zero
    //    inset padding so full-bleed square logos fill the entire 30x30 box while dark transparent
    //    logos stay legible on the white surface.
    for (const alt of ['MIN', 'OT2']) {
        const avatar = page.locator(`img[alt="${alt}"]`).first();
        await expect(avatar).toBeVisible();
        const avatarMetrics = await avatar.evaluate((img) => {
            const container = img.closest('span.rounded-lg') as HTMLElement | null;
            if (!container) return null;
            const containerStyle = getComputedStyle(container);
            const containerRect = container.getBoundingClientRect();
            const imgRect = img.getBoundingClientRect();
            return {
                bg: containerStyle.backgroundColor,
                paddingTop: containerStyle.paddingTop,
                paddingLeft: containerStyle.paddingLeft,
                containerWidth: Math.round(containerRect.width),
                containerHeight: Math.round(containerRect.height),
                imgWidth: Math.round(imgRect.width),
                imgHeight: Math.round(imgRect.height),
            };
        });
        expect(avatarMetrics).not.toBeNull();
        expect(avatarMetrics?.bg).toBe('rgb(255, 255, 255)');
        expect(avatarMetrics?.paddingTop).toBe('0px');
        expect(avatarMetrics?.paddingLeft).toBe('0px');
        expect(avatarMetrics?.imgWidth).toBe(avatarMetrics?.containerWidth);
        expect(avatarMetrics?.imgHeight).toBe(avatarMetrics?.containerHeight);
    }

    // 5. Crypto Quick Buy also renders the local live SVG without requesting dead live-x4.png.
    await page.goto('/predictions/category/crypto/quick-buy/1h', { waitUntil: 'domcontentloaded' });
    const quickBuyChip = page.locator('[data-prediction-category-scroll-key="quick-buy"]').first();
    await expect(quickBuyChip).toBeVisible({ timeout: 20_000 });
    await expect(quickBuyChip.locator('svg')).toHaveCount(1);
    await expect(quickBuyChip.locator('img')).toHaveCount(0);
    expect(deadLiveIconRequests).toEqual([]);
});
