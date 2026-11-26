import { type Page, type Route } from '@playwright/test';

import { expect, test } from './fixtures';
import {
    LONG_EVENT_ID,
    LONG_EVENT_SLUG,
    LONG_EVENT_TITLE,
    TAKE_POST_CONTENT,
    TAKE_POST_ID,
    takePost,
    TOKEN_ADDRESS,
    TOKEN_COIN_ID,
    tokenSearchResponse,
} from './server-mock/fixtures.mjs';
import {
    interceptPublish,
    ltp1Digest,
    openNewTakeComposer,
    type PublishLog,
    publishTake,
    readContext,
    requireServerMock,
    requireTakes,
} from './takes';

/**
 * FW-8380: what a Take would publish, and the Take surfaces the other specs do not reach.
 *
 * Nothing is published. `interceptPublish` answers the Lens storage upload (the metadata JSON) with
 * an error and records its body, and blocks Lens mutations and Firefly writes. Each publish test
 * asserts the recorded metadata: one `ltp1.context` attribute of the expected type and id, and the
 * identifying tags, whose digests are recomputed here with node `crypto` rather than taken from the
 * app. The detail-page entries need the server mock for pages that load on the server (event,
 * token, Take detail); see `server-mock/register.mjs`.
 */

const WALLET = '0x1111111111111111111111111111111111111111';
const TX = `0x${'1'.repeat(64)}`;
const IMAGE =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const NOW_SECONDS = Math.floor(Date.now() / 1000);
const EVENT_ID = '31552';
const EVENT_SLUG = 'israel-iraq';
const EVENT_TITLE = 'Israel military action against Iraq before November?';
const CONDITION_ID = `0x${'c'.repeat(64)}`;
const MASK = '0x69af81e73a73b40adf4f3d4223cd9b1ece623074';
const PEPE = '0x6982508145454ce325ddbe47a25d4ec3d2311933';

const TAKE_ENTRY = { name: 'Share your take…' } as const;
const TAKE_BUTTON = { name: 'Share your take' } as const;

function polymarketEvent(id: string, slug: string, title: string) {
    const start = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
    const end = new Date(Date.now() + 12 * 3600 * 1000).toISOString();
    return {
        id,
        ticker: slug,
        slug,
        title,
        description: '',
        startDate: start,
        creationDate: start,
        endDate: end,
        image: IMAGE,
        icon: IMAGE,
        active: true,
        closed: false,
        archived: false,
        new: true,
        volume: 1000,
        markets: [
            {
                id: '1',
                question: title,
                conditionId: CONDITION_ID,
                slug,
                endDate: end,
                startDate: start,
                image: IMAGE,
                icon: IMAGE,
                outcomes: '["Yes","No"]',
                outcomePrices: '["0.899","0.101"]',
                clobTokenIds: '["1","2"]',
                active: true,
                closed: false,
                archived: false,
                volume: '1000',
                umaResolutionStatuses: '[]',
                version: 'v1',
            },
        ],
    };
}

const BETS_FEED = [
    {
        owner: WALLET,
        wallet: WALLET,
        proxyWallet: WALLET,
        platform: 'polymarket',
        timestamp: NOW_SECONDS - 3600,
        side: 'buy',
        price: '0.5',
        size: '1000.4',
        usdcSize: '500.2',
        image: IMAGE,
        icon: IMAGE,
        volume: '123456789',
        conditionOutcomes: ['Yes', 'No'],
        conditionOutcomePrices: ['0.899', '0.101'],
        umaResolutionStatus: 'activated',
        transactionHash: TX,
        conditionId: CONDITION_ID,
        asset: '1',
        title: EVENT_TITLE,
        slug: EVENT_SLUG,
        topicId: EVENT_SLUG,
        outcome: 'Yes',
        outcomeIndex: 0,
        endDate: new Date(Date.now() + 40 * 24 * 3600 * 1000).toISOString(),
        rawData: { slug: EVENT_SLUG, startDate: new Date(Date.now() - 2 * 3600 * 1000).toISOString() },
    },
];

const PERPS_FEED = [
    {
        tx_key: TX,
        hash: TX,
        owner: WALLET,
        wallet: WALLET,
        coin: 'BTC',
        asset: '0',
        side: 'long',
        dir: 'Open Long',
        action: 'Open',
        pos_before: '0',
        net_sz: '1',
        crossed: 1,
        total_sz: '1',
        avg_px: '62331',
        notional: '500.2',
        leverage_setting: '10.00',
        fee: '0.1',
        fee_token: 'USDC',
        closed_pnl: '0',
        tids: ['639964898189202'],
        oids: ['595226986632'],
        fill_count: 1,
        order_count: 1,
        event_at: NOW_SECONDS - 3600,
        timestamp: String(NOW_SECONDS - 3600),
        like_count: 0,
        is_like: false,
    },
];

function feedToken(symbol: string, address: string) {
    return {
        address,
        symbol,
        name: symbol,
        logo: IMAGE,
        amount_str: '200080000',
        amount_num: '200.08',
        amount_usd: '500.2',
        decimal: 6,
        price: '2.5',
        history_price: '2.5',
        price_change_24h: '0',
    };
}

const SWAPS_FEED = [
    {
        owner: WALLET,
        chain_id: 1,
        tx_status: 'success',
        error_msg: '',
        hash: TX,
        router_address: '0x2222222222222222222222222222222222222222',
        dex_name: 'Uniswap',
        dex_logo: '',
        timestamp: String(NOW_SECONDS - 3600),
        block_number: '1',
        from_token: feedToken('MASK', MASK),
        to_token: feedToken('PEPE', PEPE),
        type: 'swap',
        target_token: feedToken('PEPE', PEPE),
        source: '',
        like_count: 0,
        is_like: false,
        is_repost: false,
        is_cross_chain: false,
        repost_count: 0,
        to_chain_id: 1,
    },
];

const PERPS_UNIVERSE = [
    { szDecimals: 5, name: 'BTC', maxLeverage: 40, marginTableId: 56 },
    { szDecimals: 4, name: 'ETH', maxLeverage: 25, marginTableId: 55 },
];
const ASSET_CTX = {
    funding: '0.0000125',
    openInterest: '35604.99',
    prevDayPx: '2223.0',
    dayNtlVlm: '3470000000',
    premium: '0',
    oraclePx: '2463.0',
    markPx: '2463.0',
    midPx: '2463.0',
    impactPxs: ['2462.9', '2463.1'],
    dayBaseVlm: '53088.4',
};

function hyperliquidInfo(body: { type?: string }) {
    switch (body.type) {
        case 'allPerpMetas':
            return [{ universe: PERPS_UNIVERSE, marginTables: [], collateralToken: 0 }];
        case 'metaAndAssetCtxs':
            return [{ universe: PERPS_UNIVERSE, marginTables: [] }, [ASSET_CTX, ASSET_CTX]];
        case 'clearinghouseState':
            return { assetPositions: [] };
        case 'candleSnapshot':
            return [];
        default:
            return null;
    }
}

const notStubbed = (route: Route) =>
    route.fulfill({ status: 404, json: { code: 404, error: ['not stubbed in the hermetic suite'] } });

/**
 * Backend stubs shared by every surface here; Takes lists are empty unless the test serves one.
 * Returns the publish log of `interceptPublish`, registered between the catch-alls and the stubs.
 */
async function stubBackend(page: Page, { signedIn = true }: { signedIn?: boolean } = {}): Promise<PublishLog> {
    const baseURL = test.info().project.use.baseURL;
    if (signedIn) {
        // /following/* is signed-in only; the proxy reads this cookie, the client the seeded session.
        await page.context().addCookies([{ name: 'firefly_session_hint', value: '1', url: baseURL, sameSite: 'Lax' }]);
    }
    await page.route('https://api.firefly.land/**', notStubbed);
    await page.route('https://api-dev.firefly.land/**', notStubbed);
    await page.route('https://firefly.r2d2.to/**', notStubbed);
    await page.routeWebSocket(/hyperliquid\.xyz/, () => {});
    const log = await interceptPublish(page);
    // The token page resolves its token again on the client, from the same worker the server mock answers.
    await page.route('https://firefly.r2d2.to/token/search**', (route) => {
        const json = tokenSearchResponse(new URL(route.request().url()).searchParams.get('coingecko_id'));
        return json ? route.fulfill({ json }) : notStubbed(route);
    });
    await page.route('https://api.hyperliquid.xyz/info', (route) =>
        route.fulfill({ json: hyperliquidInfo(route.request().postDataJSON() ?? {}) }),
    );
    await page.route('**/v2/feed/following/bets', (route) =>
        route.fulfill({ json: { code: 200, data: { result: BETS_FEED } } }),
    );
    await page.route('**/v2/feed/following/perps', (route) =>
        route.fulfill({ json: { code: 200, data: { result: PERPS_FEED } } }),
    );
    await page.route('**/v2/feed/following/swaps', (route) =>
        route.fulfill({ json: { code: 200, data: { result: SWAPS_FEED } } }),
    );
    await page.route('**/v1/polymarket/event/detail**', (route) => {
        const slug = new URL(route.request().url()).searchParams.get('slug');
        const event =
            slug === LONG_EVENT_SLUG
                ? polymarketEvent(LONG_EVENT_ID, LONG_EVENT_SLUG, LONG_EVENT_TITLE)
                : polymarketEvent(EVENT_ID, EVENT_SLUG, EVENT_TITLE);
        return route.fulfill({ json: { code: 0, data: event } });
    });
    await page.route('https://api.lens.xyz/graphql', (route) => {
        const body = route.request().postDataJSON() as { operationName?: string; variables?: unknown };
        const empty = { items: [], pageInfo: { next: null, prev: null } };
        switch (body.operationName) {
            case 'FireflyLensPosts':
                return route.fulfill({ json: { data: { posts: empty } } });
            case 'FireflyLensPostReferences':
                return route.fulfill({ json: { data: { postReferences: empty } } });
            case 'FireflyLensPost':
                if (JSON.stringify(body.variables).includes(TAKE_POST_ID)) {
                    return route.fulfill({ json: { data: { value: takePost() } } });
                }
        }
        return route.fallback();
    });
    return log;
}

/** Shared modals live in a lazy chunk; wait for it before clicking a modal opener. Call before goto. */
function waitForModalHost(page: Page) {
    return page.waitForResponse((response) => response.url().includes('apps_web_src_modals_'), { timeout: 60_000 });
}

function expectTags(tags: string[], expected: string[]) {
    for (const tag of expected) expect(tags, tag).toContain(tag);
}

// The login-modal open event is lost with trace DOM snapshots on (see fw-8177-signup-flow.spec.ts).
test.use({ viewport: { width: 1280, height: 2000 }, trace: { mode: 'retain-on-failure', snapshots: false } });
test.beforeEach(requireTakes);

test.describe('Take entry signed out', () => {
    test('the detail tab entry opens the sign-in step, not the composer', async ({ browser }) => {
        const context = await browser.newContext({ baseURL: test.info().project.use.baseURL });
        const page = await context.newPage();
        await stubBackend(page, { signedIn: false });
        const modalHost = waitForModalHost(page);
        await page.goto('/perpetuals/BTC');
        await modalHost;

        await page.getByRole('tab', { name: 'Takes' }).click();
        await page.getByRole('button', TAKE_ENTRY).click();

        // Signing in happens on /signup's sign-in step; the composer must not open.
        await expect(page.getByText('Pick a way to sign in', { exact: true })).toBeVisible({ timeout: 30_000 });
        await expect(page).toHaveURL(/\/signup/);
        await expect(page.getByText('New Take', { exact: true })).toHaveCount(0);
        await context.close();
    });
});

test.describe('Take publish payloads', () => {
    test('the perps Takes tab entry publishes a perps-market Take', async ({ page }) => {
        const log = await stubBackend(page);
        const modalHost = waitForModalHost(page);
        await page.goto('/perpetuals/BTC');
        await modalHost;

        const tab = page.getByRole('tab', { name: 'Takes' });
        await expect(tab).toBeVisible({ timeout: 30_000 });
        await tab.click();
        const dialog = await openNewTakeComposer(page, page.getByRole('button', TAKE_ENTRY));
        const metadata = await publishTake(dialog, log);

        const [context] = readContext(metadata).contexts;
        expect(context).toMatchObject({ type: 'hyperliquid-perp-market', id: 'hyperliquid:mainnet:perp:0' });
        expectTags(metadata.tags, [
            'ltp1',
            'ltp1/type/hyperliquid-perp-market',
            `ltp1/entity/${ltp1Digest('entity', 'hyperliquid:mainnet:perp:0')}`,
            'ltp1/entity/BTC',
        ]);
        expect(log.lensMutations).toEqual([]);
    });

    test('a token page Takes tab entry publishes an onchain-asset Take', async ({ page }) => {
        requireServerMock();
        const log = await stubBackend(page);
        const modalHost = waitForModalHost(page);
        await page.goto(`/token/cex/${TOKEN_COIN_ID}`);
        await modalHost;

        const tab = page.getByRole('navigation', { name: 'Tabs' }).getByRole('link', { name: 'Takes', exact: true });
        await expect(tab).toBeVisible({ timeout: 30_000 });
        await tab.click();
        const dialog = await openNewTakeComposer(page, page.getByRole('button', TAKE_ENTRY));
        const metadata = await publishTake(dialog, log);

        const assetId = `eip155:1/erc20:${TOKEN_ADDRESS}`;
        const [context] = readContext(metadata).contexts;
        expect(context).toMatchObject({ type: 'onchain-asset', id: assetId });
        expectTags(metadata.tags, [
            'ltp1/type/onchain-asset',
            `ltp1/asset/${ltp1Digest('asset', assetId)}`,
            'ltp1/network/1',
            'ltp1/ticker/hrmt',
            'ltp1/name/hermetic-coin',
        ]);
        expect(log.lensMutations).toEqual([]);
    });

    test('an event whose slug is too long for lpt1 publishes the LTP-1 Take without legacy tags', async ({ page }) => {
        requireServerMock();
        expect(LONG_EVENT_SLUG.length).toBeGreaterThan(40);
        const log = await stubBackend(page);
        const modalHost = waitForModalHost(page);
        await page.goto(`/polymarket/event/${LONG_EVENT_SLUG}`);
        await modalHost;

        const tab = page.getByRole('navigation', { name: 'Tabs' }).getByRole('button', { name: 'Takes', exact: true });
        await expect(tab).toBeVisible({ timeout: 30_000 });
        await tab.click();
        const dialog = await openNewTakeComposer(page, page.getByRole('button', TAKE_ENTRY));
        const metadata = await publishTake(dialog, log);

        const [context] = readContext(metadata).contexts;
        expect(context).toMatchObject({ type: 'polymarket-market', id: `polymarket:event:${LONG_EVENT_ID}` });
        expectTags(metadata.tags, [
            'ltp1/type/polymarket-market',
            `ltp1/entity/${ltp1Digest('entity', `polymarket:event:${LONG_EVENT_ID}`)}`,
        ]);
        expect(metadata.tags.filter((tag) => tag.startsWith('lpt1'))).toEqual([]);
        expect(log.lensMutations).toEqual([]);
    });

    test('the Take button on a prediction activity cell publishes a polymarket-trade Take', async ({ page }) => {
        const log = await stubBackend(page);
        const modalHost = waitForModalHost(page);
        await page.goto('/following/predictions');
        await modalHost;

        const cell = page.locator('div.border-b', { hasText: EVENT_TITLE }).first();
        await expect(cell).toBeVisible({ timeout: 30_000 });
        const dialog = await openNewTakeComposer(page, cell.getByRole('button', TAKE_BUTTON));
        const metadata = await publishTake(dialog, log);

        const id = `polymarket:trade:${TX}`;
        const [context] = readContext(metadata).contexts;
        expect(context).toMatchObject({ type: 'polymarket-trade', id });
        expectTags(metadata.tags, [
            'ltp1/type/polymarket-trade',
            `ltp1/trade/${ltp1Digest('trade', id)}`,
            `ltp1/transaction/${ltp1Digest('transaction', `eip155:137/tx:${TX}`)}`,
            `ltp1/entity/${ltp1Digest('entity', `polymarket:event:${EVENT_ID}`)}`,
        ]);
        expect(log.lensMutations).toEqual([]);
    });

    test('the Take button on a perps activity cell publishes a perps-trade Take with its action', async ({ page }) => {
        const log = await stubBackend(page);
        const modalHost = waitForModalHost(page);
        await page.goto('/following/trades');
        await modalHost;

        const cell = page.locator('article', { has: page.getByTestId('perps-activity-summary') }).first();
        await expect(cell).toBeVisible({ timeout: 30_000 });
        const dialog = await openNewTakeComposer(page, cell.getByRole('button', TAKE_BUTTON));
        const metadata = await publishTake(dialog, log);

        const id = `hyperliquid:mainnet:trade:${TX}`;
        const [context] = readContext(metadata).contexts;
        expect(context).toMatchObject({ type: 'hyperliquid-perp-trade', id, data: { coin: 'BTC', action: 'open' } });
        expectTags(metadata.tags, [
            'ltp1/type/hyperliquid-perp-trade',
            `ltp1/trade/${ltp1Digest('trade', id)}`,
            `ltp1/entity/${ltp1Digest('entity', 'hyperliquid:mainnet:perp:0')}`,
            'ltp1/entity/BTC',
        ]);
        expect(log.lensMutations).toEqual([]);
    });

    test('the Take button on a swap activity cell publishes a token-swap Take', async ({ page }) => {
        const log = await stubBackend(page);
        const modalHost = waitForModalHost(page);
        await page.goto('/following/trades');
        await modalHost;

        const cell = page.locator('article', { has: page.getByTestId('swap-activity-summary') }).first();
        await expect(cell).toBeVisible({ timeout: 30_000 });
        const dialog = await openNewTakeComposer(page, cell.getByRole('button', TAKE_BUTTON));
        const metadata = await publishTake(dialog, log);

        const id = `eip155:1/tx:${TX}`;
        const [context] = readContext(metadata).contexts;
        expect(context).toMatchObject({ type: 'token-swap', id });
        expectTags(metadata.tags, [
            'ltp1/type/token-swap',
            `ltp1/transaction/${ltp1Digest('transaction', id)}`,
            `ltp1/fromAsset/${ltp1Digest('asset', `eip155:1/erc20:${MASK}`)}`,
            `ltp1/toAsset/${ltp1Digest('asset', `eip155:1/erc20:${PEPE}`)}`,
        ]);
        expect(log.lensMutations).toEqual([]);
    });
});

test.describe('Take detail page', () => {
    test.beforeEach(requireServerMock);

    test('shows the Take with its card and only the Take actions', async ({ page }) => {
        await stubBackend(page);
        const response = await page.goto(`/post/lens/${TAKE_POST_ID}`);
        expect(response?.status()).toBe(200);

        const take = page.locator('article').filter({ hasText: TAKE_POST_CONTENT }).first();
        await expect(take.getByText(TAKE_POST_CONTENT, { exact: true })).toBeVisible({ timeout: 30_000 });
        await expect(take.getByTestId('take-card-perps-market')).toBeVisible({ timeout: 30_000 });
        await expect(take.getByTestId('take-card-perps-market')).toContainText('ETH-USDC');
        // A Take shows Comment, Like, Tips and Share; no repost, collect or bookmark.
        await expect(page.getByRole('button', { name: /repost|mirror|collect|bookmark/i })).toHaveCount(0);
    });
});
