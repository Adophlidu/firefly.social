import { type Page, type Route } from '@playwright/test';

import { expect, test } from './fixtures';

/**
 * FW-8334: the Perps and Swap rows of the trades feed read as one sentence per locale.
 *
 * English keeps the design's order ("Opened 10x Long BTC worth $500.20 at $62,331"); Chinese
 * needs a different word order ("已开仓 价值 $500.20 的 BTC（10x 做多），成交价 $62,331"), which is
 * why each row is a single Lingui message instead of translated word fragments. The feed is
 * stubbed with one activity per action so every sentence shape is on the page at once.
 */

const WALLET = '0x1111111111111111111111111111111111111111';
// a 1x1 transparent PNG: with a logo the token tag renders an image, without one a letter placeholder
const PNG_1X1 =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

function perps(action: string, dir: string, overrides: Record<string, unknown> = {}) {
    return {
        tx_key: `perps-${action}`,
        hash: `0x${action}`,
        owner: WALLET,
        wallet: WALLET,
        coin: 'BTC',
        side: dir.endsWith('Long') ? 'long' : 'short',
        dir,
        action,
        pos_before: '0',
        net_sz: '1',
        crossed: 1,
        total_sz: '1',
        avg_px: '62331',
        notional: '500.2',
        leverage_setting: '10.00',
        fee: '0',
        closed_pnl: '0',
        fill_count: 1,
        order_count: 1,
        event_at: 1_700_000_000,
        timestamp: '1700000000',
        like_count: 0,
        is_like: false,
        ...overrides,
    };
}

function token(symbol: string, overrides: Record<string, unknown> = {}) {
    return {
        address: `0x${symbol.toLowerCase()}`,
        symbol,
        name: symbol,
        logo: PNG_1X1,
        amount_str: '200080000',
        amount_num: '200.08',
        amount_usd: '500.2',
        decimal: 6,
        price: '2.5',
        history_price: '2.5',
        price_change_24h: '0',
        ...overrides,
    };
}

function swap(type: 'buy' | 'sell' | 'swap', overrides: Record<string, unknown> = {}) {
    return {
        owner: WALLET,
        chain_id: 1,
        tx_status: 'success',
        error_msg: '',
        hash: `0xswap-${type}-${overrides.is_cross_chain ? 'bridge' : 'single'}`,
        router_address: '0x2222222222222222222222222222222222222222',
        dex_name: 'Uniswap',
        dex_logo: '',
        timestamp: '1700000000',
        block_number: '1',
        from_token: token('MASK'),
        to_token: token('PEPE'),
        type,
        target_token: token(type === 'sell' ? 'MASK' : 'PEPE'),
        source: '',
        like_count: 0,
        is_like: false,
        is_repost: false,
        is_cross_chain: false,
        repost_count: 0,
        to_chain_id: 1,
        ...overrides,
    };
}

const PERPS_FEED = [
    perps('Open', 'Open Long'),
    perps('Close', 'Close Short'),
    perps('Increased', 'Open Long'),
    perps('Reduced', 'Close Short'),
    perps('Flip', 'Open Long', { pos_before: '-1', net_sz: '3' }),
];

const SWAPS_FEED = [swap('buy'), swap('sell'), swap('swap'), swap('swap', { is_cross_chain: true, to_chain_id: 8453 })];

async function stubTradesFeed(page: Page, baseURL: string | undefined) {
    // /following/* is signed-in only; the proxy reads this cookie, the client the seeded session.
    await page.context().addCookies([{ name: 'firefly_session_hint', value: '1', url: baseURL, sameSite: 'Lax' }]);

    const notStubbed = (route: Route) =>
        route.fulfill({ status: 404, json: { code: 404, error: ['not stubbed in the hermetic suite'] } });
    await page.route('https://api.firefly.land/**', notStubbed);
    await page.route('https://api-dev.firefly.land/**', notStubbed);
    await page.route('**/v2/feed/following/perps', (route) =>
        route.fulfill({ json: { code: 200, data: { result: PERPS_FEED } } }),
    );
    await page.route('**/v2/feed/following/swaps', (route) =>
        route.fulfill({ json: { code: 200, data: { result: SWAPS_FEED } } }),
    );
}

const SUMMARY = '[data-testid="perps-activity-summary"], [data-testid="swap-activity-summary"]';

async function readSummaries(page: Page) {
    await expect(page.locator(SUMMARY)).toHaveCount(PERPS_FEED.length + SWAPS_FEED.length);
    const texts = await page.locator(SUMMARY).allTextContents();
    return texts.map((text) => text.replace(/\s+/g, ' ').trim()).sort();
}

// Tall enough for the virtual list to mount all nine rows at once.
test.use({ viewport: { width: 1280, height: 2400 } });

const CASES = [
    {
        locale: 'en',
        path: '/following/trades',
        expected: [
            'Opened10x Long BTC worth $500.20 at $62,331',
            'Closed10x Short BTC worth $500.20 at $62,331',
            'Increased10x Long BTC worth $500.20 at $62,331',
            'Reduced10x Short BTC worth $500.20 at $62,331',
            'ReversedShort→10x Long BTC worth $500.20 at $62,331',
            'Bought$500.20 PEPE at $2.50 on Uniswap',
            'Sold$500.20 MASK at $2.50 on Uniswap',
            'Swapped$500.20 MASK to PEPE on Uniswap',
            'Bridged$500.20 MASK to PEPE on Uniswap',
        ],
    },
    {
        locale: 'zh-Hans',
        path: '/zh-Hans/following/trades',
        expected: [
            '已开仓价值 $500.20 的 BTC（10x 做多），成交价 $62,331',
            '已平仓价值 $500.20 的 BTC（10x 做空），成交价 $62,331',
            '已加仓价值 $500.20 的 BTC（10x 做多），成交价 $62,331',
            '已减仓价值 $500.20 的 BTC（10x 做空），成交价 $62,331',
            '已反向开仓价值 $500.20 的 BTC（做空 → 10x 做多），成交价 $62,331',
            '已买入价值 $500.20 的 PEPE，成交价 $2.50 （经由 Uniswap）',
            '已卖出价值 $500.20 的 MASK，成交价 $2.50 （经由 Uniswap）',
            '已兑换价值 $500.20 的 MASK 为 PEPE （经由 Uniswap）',
            '已跨链兑换价值 $500.20 的 MASK 为 PEPE （经由 Uniswap）',
        ],
    },
    {
        locale: 'zh-Hant',
        path: '/zh-Hant/following/trades',
        expected: [
            '已開倉價值 $500.20 的 BTC（10x 做多），成交價 $62,331',
            '已平倉價值 $500.20 的 BTC（10x 做空），成交價 $62,331',
            '已加倉價值 $500.20 的 BTC（10x 做多），成交價 $62,331',
            '已減倉價值 $500.20 的 BTC（10x 做空），成交價 $62,331',
            '已反向開倉價值 $500.20 的 BTC（做空 → 10x 做多），成交價 $62,331',
            '已買入價值 $500.20 的 PEPE，成交價 $2.50 （經由 Uniswap）',
            '已賣出價值 $500.20 的 MASK，成交價 $2.50 （經由 Uniswap）',
            '已兌換價值 $500.20 的 MASK 為 PEPE （經由 Uniswap）',
            '已跨鏈兌換價值 $500.20 的 MASK 為 PEPE （經由 Uniswap）',
        ],
    },
];

for (const { locale, path, expected } of CASES) {
    test(`trade feed rows read as one sentence in ${locale}`, async ({ page, baseURL }) => {
        const pageErrors: string[] = [];
        page.on('pageerror', (error) => pageErrors.push(error.message));

        await stubTradesFeed(page, baseURL);
        await page.goto(path);

        expect(await readSummaries(page)).toEqual([...expected].sort());
        expect(pageErrors, `client pageerror(s):\n${pageErrors.join('\n')}`).toHaveLength(0);

        await page.screenshot({ path: `.ff-task/FW-8334/verification/feed-${locale}.png`, fullPage: true });
    });
}

test('swap and perps action tags share the same regular weight and text colour', async ({ page, baseURL }) => {
    await stubTradesFeed(page, baseURL);
    await page.goto('/following/trades');
    await expect(page.locator(SUMMARY)).toHaveCount(PERPS_FEED.length + SWAPS_FEED.length);

    const styleOf = (testId: string) =>
        page
            .locator(`[data-testid="${testId}"]`)
            .first()
            .evaluate((row) => {
                const pillStyle = getComputedStyle(row.firstElementChild!);
                const sentenceStyle = getComputedStyle(row);
                return {
                    pillWeight: pillStyle.fontWeight,
                    pillColor: pillStyle.color,
                    sentenceWeight: sentenceStyle.fontWeight,
                    sentenceColor: sentenceStyle.color,
                };
            });

    const perpsStyle = await styleOf('perps-activity-summary');
    const swapStyle = await styleOf('swap-activity-summary');

    expect(perpsStyle.pillWeight).toBe('400');
    expect(swapStyle).toEqual(perpsStyle);
});
