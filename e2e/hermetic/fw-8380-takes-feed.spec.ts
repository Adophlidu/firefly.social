import { type Page, type Route } from '@playwright/test';

import { expect, test } from './fixtures';

/**
 * FW-8380: the Takes tab on Home (For you and Following) and on the Firefly profile. The Lens
 * `posts` query is stubbed per filter and recorded, so the specs check both the request (Firefly
 * app, six type tags, top-level and quotes, the list's author or score filter) and the cells (one
 * per context type, each with its card). The live badge sources are stubbed and counted.
 *
 * Needs NEXT_PUBLIC_TRADING_COMMENTS (the tests skip when the tab is not there). The profile
 * layout reads `/v2/wallet/profileinfo` on the server, which the browser cannot stub: those tests
 * need a dev server that can reach the Firefly API (`NEXT_PUBLIC_FIREFLY_DEV_API=disabled` uses the
 * public production API) and skip when the profile 404s.
 */

const FIREFLY_APP = '0x2F205D5bbDB60c170adF81Fb6C0F2F79331f3fAE';
const WALLET = '0x368a9c423d0ce3d9887950125b1db4bb306c1b7d';
const IMAGE =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const NOW_SECONDS = Math.floor(Date.now() / 1000);
const EVENT_SLUG = 'israel-iraq';
const CONDITION_ID = '0x' + 'c'.repeat(64);
const USDC = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';
const WETH = '0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2';
const TX = '0x' + '1'.repeat(64);
const TX2 = '0x' + '2'.repeat(64);
const TX3 = '0x' + '3'.repeat(64);

/** A Firefly account with a Firefly Lens account in production `profileinfo` (`ff-3076814404`). */
const PROFILE_UID = '3076814404';
const PROFILE_LENS_ACCOUNT = '0xb140c7ff799a928bb82d4bcbb67277c23497c40e';
/** A Firefly account whose production `profileinfo` lists no Firefly Lens account. */
const PROFILE_WITHOUT_LENS_UID = '1690690505';

const TAKE_TYPE_TAGS = [
    'ltp1/type/polymarket-market',
    'ltp1/type/polymarket-trade',
    'ltp1/type/token-swap',
    'ltp1/type/hyperliquid-perp-market',
    'ltp1/type/hyperliquid-perp-trade',
    'ltp1/type/onchain-asset',
];

const MARKET_INFO = {
    id: '31552',
    slug: EVENT_SLUG,
    title: 'Israel military action against Iraq before November?',
    icon: IMAGE,
    version: 'v1',
    gameId: '',
};

const PERPS_TRADE = {
    type: 'hyperliquid-perp-trade',
    id: `hyperliquid:mainnet:trade:${TX}`,
    platform: 'hyperliquid',
    categories: ['derivatives/perpetuals'],
    creatorIdentities: {
        wallet: { senderWallet: WALLET },
        identities: { platform: 'firefly', id: '1', name: 'Judd' },
    },
    data: {
        marketId: 'hyperliquid:mainnet:perp:0',
        coin: 'BTC',
        user: WALLET,
        tid: '1',
        oid: '1',
        side: 'B',
        dir: 'Open Long',
        px: '62331',
        sz: '0.008025',
        time: String(NOW_SECONDS - 3600),
        priceQuote: 'iso4217:USD',
        fee: '0.1',
        feeToken: 'USDC',
        closedPnl: '0.0',
        leverage: 10,
        txHash: TX,
    },
};

const CONTEXTS = {
    'perps-trade': PERPS_TRADE,
    'perps-market': {
        type: 'hyperliquid-perp-market',
        id: 'hyperliquid:mainnet:perp:1',
        platform: 'hyperliquid',
        categories: ['derivatives/perpetuals'],
        asset: 1,
        market: { name: 'ETH' },
    },
    'prediction-market': {
        type: 'polymarket-market',
        id: `polymarket:event:${MARKET_INFO.id}`,
        platform: 'polymarket',
        categories: ['prediction-market'],
        data: { market: MARKET_INFO },
    },
    'prediction-trade': {
        type: 'polymarket-trade',
        id: `polymarket:trade:${TX}`,
        platform: 'polymarket',
        categories: ['prediction-market'],
        creatorIdentities: {
            wallet: { senderWallet: WALLET },
            identities: { platform: 'firefly', id: '1', name: 'Judd' },
        },
        data: {
            market: MARKET_INFO,
            trade: {
                condition_id: CONDITION_ID,
                icon: IMAGE,
                outcome: 'Yes',
                outcome_index: 0,
                price: 0.5,
                proxy_wallet: WALLET,
                side: 'BUY',
                size: 1000.4,
                timestamp: NOW_SECONDS - 3600,
                title: MARKET_INFO.title,
                token_id: '1',
                transaction_hash: TX,
            },
        },
    },
    swap: {
        type: 'token-swap',
        id: `eip155:1/tx:${TX}`,
        platform: 'uniswap',
        categories: ['defi/swap'],
        network: 'eip155:1',
        creatorIdentities: {
            wallet: { senderWallet: WALLET },
            identities: { platform: 'firefly', id: '1', name: 'Judd' },
        },
        data: {
            fromAsset: {
                assetId: `eip155:1/erc20:${USDC}`,
                name: 'USD Coin',
                symbol: 'USDC',
                decimals: 6,
                quantity: { raw: '500200000', decimals: 6, display: '500.2' },
            },
            toAsset: {
                assetId: `eip155:1/erc20:${WETH}`,
                name: 'Wrapped Ether',
                symbol: 'WETH',
                decimals: 18,
                quantity: { raw: '200000000000000000', decimals: 18, display: '0.2' },
            },
            side: 'buy',
            txType: 'swap',
            txHash: TX,
            usd_value: '500.20',
            timestamp: NOW_SECONDS - 3600,
        },
    },
    token: {
        type: 'onchain-asset',
        id: `eip155:1/erc20:${USDC}`,
        categories: ['asset/fungible-token'],
        network: 'eip155:1',
        data: {
            asset: {
                kind: 'fungible-token',
                standard: 'erc20',
                assetId: `eip155:1/erc20:${USDC}`,
                name: 'USD Coin',
                symbol: 'USDC',
                decimals: 6,
            },
        },
    },
    'token-native': {
        type: 'onchain-asset',
        id: 'eip155:1/slip44:60',
        categories: ['asset/native'],
        network: 'eip155:1',
        data: {
            asset: {
                kind: 'native',
                standard: 'slip44',
                assetId: 'eip155:1/slip44:60',
                name: 'Ether',
                symbol: 'ETH',
                decimals: 18,
            },
        },
    },
    'perps-increased': {
        ...PERPS_TRADE,
        id: `hyperliquid:mainnet:trade:${TX2}`,
        data: { ...PERPS_TRADE.data, txHash: TX2, action: 'Increased' },
    },
    'perps-reduced': {
        ...PERPS_TRADE,
        id: `hyperliquid:mainnet:trade:${TX3}`,
        data: { ...PERPS_TRADE.data, txHash: TX3, dir: 'Close Long', action: 'reduced' },
    },
} as const;

type TakeKind = keyof typeof CONTEXTS;

/** One Take per LTP-1 context type. */
const SIX_KINDS: TakeKind[] = ['perps-trade', 'perps-market', 'prediction-market', 'prediction-trade', 'swap', 'token'];

const TEST_IDS: Partial<Record<TakeKind, string>> = {
    'perps-trade': 'take-card-perps-trade',
    'perps-market': 'take-card-perps-market',
    'prediction-market': 'take-card-polymarket-market',
    'prediction-trade': 'take-card-polymarket-trade',
    swap: 'take-card-token-swap',
    token: 'take-card-onchain-asset',
};

/** Lens accounts with a Firefly (Privy) wallet each, for the badge lookups. */
const AUTHORS = Array.from({ length: 4 }, (_, i) => ({
    account: `0x${'abcd'[i].repeat(40)}`,
    wallet: `0x${String(i + 1).repeat(40)}`,
    name: `taker${i}`,
}));

function lensPost(kind: TakeKind, index: number, authorIndex: number, label: string) {
    const { account, name } = AUTHORS[authorIndex];
    return {
        __typename: 'Post',
        id: String(9000 + index),
        author: {
            address: account,
            owner: account,
            username: {
                localName: name,
                namespace: '0x1aA55B9042f08f45825dC4b651B64c9F98Af4615',
                value: `lens/${name}`,
            },
            metadata: { name, bio: null, picture: IMAGE, attributes: [] },
            operations: null,
            hasSubscribed: false,
        },
        slug: `take-${index}`,
        isEdited: false,
        isDeleted: false,
        timestamp: new Date(Date.now() - (index + 1) * 60_000).toISOString(),
        contentUri: '',
        feed: { address: '0xcB5E109FFC0E15565082d78E68dDDf2573703580', group: null },
        app: { address: FIREFLY_APP, metadata: { name: 'Firefly' } },
        metadata: {
            __typename: 'TextOnlyMetadata',
            content: `${label} ${kind} take.`,
            locale: 'en-US',
            tags: ['ltp1', TAKE_TYPE_TAGS[0]],
            attributes: [
                { key: 'ltp1.context', value: JSON.stringify({ version: '1.0', contexts: [CONTEXTS[kind]] }) },
            ],
        },
        mentions: [],
        stats: { bookmarks: 0, comments: 0, reposts: 0, quotes: 0, collects: 0, upvotes: 1 },
        operations: null,
        actions: [],
        root: null,
        quoteOf: null,
        commentOn: null,
    };
}

/** The six types, one each, by different authors. */
function sixTakes(label: string) {
    return SIX_KINDS.map((kind, index) => lensPost(kind, index, index % AUTHORS.length, label));
}

/** 20 Takes of mixed types and authors (some author + target pairs repeat), for the badge counts. */
function mixedTakes(label: string) {
    return Array.from({ length: 20 }, (_, index) =>
        lensPost(SIX_KINDS[index % SIX_KINDS.length], index, index % AUTHORS.length, label),
    );
}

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

function hyperliquidInfo(body: { type?: string; req?: { startTime?: number } }) {
    switch (body.type) {
        case 'allPerpMetas':
            return [{ universe: PERPS_UNIVERSE, marginTables: [], collateralToken: 0 }];
        case 'metaAndAssetCtxs':
            return [{ universe: PERPS_UNIVERSE, marginTables: [] }, [ASSET_CTX, ASSET_CTX]];
        case 'candleSnapshot': {
            const start = body.req?.startTime ?? Date.now() - 24 * 3600 * 1000;
            return Array.from({ length: 24 }, (_, i) => {
                const price = String(2300 + Math.round(80 * Math.sin(i / 2)) + i * 6);
                return {
                    t: start + i * 3600 * 1000,
                    T: start + (i + 1) * 3600 * 1000,
                    s: 'ETH',
                    i: '1h',
                    o: price,
                    c: price,
                    h: price,
                    l: price,
                    v: '1',
                    n: 1,
                };
            });
        }
        default:
            return null;
    }
}

const POLYMARKET_EVENT = {
    id: MARKET_INFO.id,
    ticker: EVENT_SLUG,
    slug: EVENT_SLUG,
    title: MARKET_INFO.title,
    description: '',
    startDate: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    creationDate: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    endDate: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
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
            question: MARKET_INFO.title,
            conditionId: CONDITION_ID,
            slug: EVENT_SLUG,
            endDate: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
            startDate: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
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

interface PostsFilter {
    apps?: string[];
    authors?: string[];
    accountScore?: { atLeast?: number };
    postTypes?: string[];
    metadata?: { tags?: { oneOf?: string[] } };
}

interface Recorder {
    filters: PostsFilter[];
    followingAuthorsRequests: number;
    badge: { profileInfo: number; portfolio: number; positions: number; clearinghouse: number; tokens: number };
}

function createRecorder(): Recorder {
    return {
        filters: [],
        followingAuthorsRequests: 0,
        badge: { profileInfo: 0, portfolio: 0, positions: 0, clearinghouse: 0, tokens: 0 },
    };
}

async function stubTakes(
    page: Page,
    recorder: Recorder,
    { posts, followingAuthors = [] }: { posts: (filter: PostsFilter) => unknown[]; followingAuthors?: string[] },
) {
    const notStubbed = (route: Route) =>
        route.fulfill({ status: 404, json: { code: 404, error: ['not stubbed in the hermetic suite'] } });
    await page.route('https://api.firefly.land/**', notStubbed);
    await page.route('https://api-dev.firefly.land/**', notStubbed);
    await page.route('https://firefly.r2d2.to/**', notStubbed);
    await page.routeWebSocket(/hyperliquid\.xyz/, () => {});

    await page.route('**/lens/account/list', (route) => {
        recorder.followingAuthorsRequests += 1;
        return route.fulfill({ json: { code: 0, data: followingAuthors } });
    });
    await page.route('**/v1/polymarket/event/detail**', (route) =>
        route.fulfill({ json: { code: 0, data: POLYMARKET_EVENT } }),
    );
    await page.route('**/v2/wallet/detect**', (route) =>
        route.fulfill({
            json: {
                code: 0,
                data: {
                    list: [
                        {
                            type: 'eth',
                            chain: 'eth',
                            chain_id: '1',
                            address_type: 'contract',
                            contract_type: 'ERC20',
                            contract_info: {
                                id: `eth_${USDC}`,
                                type: 'token',
                                attributes: {
                                    address: USDC,
                                    name: 'USD Coin',
                                    symbol: 'USDC',
                                    decimals: 6,
                                    coingecko_coin_id: 'usd-coin',
                                    price_usd: '0.9995',
                                    market_cap_usd: '69000000000',
                                },
                            },
                        },
                    ],
                },
            },
        }),
    );
    // The Swap button of the token card follows OKX's supported chains, as on the token page.
    await page.route('**/api/v6/dex/aggregator/supported/chain**', (route) =>
        route.fulfill({
            json: {
                code: '0',
                data: [
                    { chainId: 1, chainIndex: 1, chainName: 'Ethereum', dexTokenApproveAddress: `0x${'4'.repeat(40)}` },
                ],
            },
        }),
    );
    await page.route('**/v2/token/single_token**', (route) => {
        if (new URL(route.request().url()).searchParams.get('coingecko_id') !== 'ethereum') return notStubbed(route);
        return route.fulfill({
            json: {
                code: 0,
                data: {
                    id: 'ethereum',
                    symbol: 'eth',
                    name: 'Ethereum',
                    market_cap_rank: 2,
                    market_data: {
                        token_price_usd: 2463,
                        market_cap_usd: 296000000000,
                        price_change_percentage_24h: 1.8,
                    },
                },
            },
        });
    });
    await page.route('https://firefly.r2d2.to/token/search**', (route) => {
        const isEther = new URL(route.request().url()).searchParams.get('coingecko_id') === 'ethereum';
        return route.fulfill({
            json: {
                success: true,
                data: isEther
                    ? {
                          id: 'ethereum',
                          symbol: 'ETH',
                          name: 'Ethereum',
                          price: 2463,
                          type: 'FungibleToken',
                          logoURL: IMAGE,
                          rank: 2,
                      }
                    : {
                          id: 'usd-coin',
                          symbol: 'USDC',
                          address: USDC,
                          name: 'USDC',
                          price: 0.9995,
                          type: 'FungibleToken',
                          logoURL: IMAGE,
                          rank: 5,
                      },
            },
        });
    });
    // Live badge sources, counted per request.
    await page.route('**/v2/wallet/profileinfo/list', async (route) => {
        const body = route.request().postDataJSON() as { lensProfileId?: string[] };
        if (!body.lensProfileId) return notStubbed(route);
        recorder.badge.profileInfo += 1;
        const profiles = AUTHORS.map(({ account, wallet }) => ({
            [account]: { walletProfiles: [{ address: wallet, dataSource: 'privy' }], solanaWalletProfiles: [] },
        }));
        return route.fulfill({ json: { code: 0, data: { lensProfileId: profiles } } });
    });
    await page.route('**/v1/bets/portfolio', (route) => {
        recorder.badge.portfolio += 1;
        const { wallet } = route.request().postDataJSON() as { wallet: string[] };
        return route.fulfill({
            json: {
                code: 0,
                data: {
                    result: wallet.map((w) => ({ platform: 'polymarket', wallet: w, proxy: `0x${'5'.repeat(40)}` })),
                },
            },
        });
    });
    await page.route('**/v3/polymarket/current/positions**', (route) => {
        recorder.badge.positions += 1;
        return route.fulfill({ json: { code: 0, data: { result: [], next_cursor: null } } });
    });
    await page.route('**/swap/wallet/asset/muti-chain**', (route) => {
        recorder.badge.tokens += 1;
        return route.fulfill({ json: { code: 0, data: { code: '0', data: { tokenAssets: [] } } } });
    });
    await page.route('https://api.hyperliquid.xyz/info', (route) => {
        const request = (route.request().postDataJSON() ?? {}) as { type?: string };
        if (request.type === 'clearinghouseState') {
            recorder.badge.clearinghouse += 1;
            return route.fulfill({ json: { assetPositions: [] } });
        }
        return route.fulfill({ json: hyperliquidInfo(request) });
    });
    await page.route('https://api.lens.xyz/graphql', async (route) => {
        const request = route.request().postDataJSON() as {
            operationName?: string;
            variables?: { request?: { filter?: PostsFilter } };
        };
        if (request.operationName === 'FireflyLensPosts') {
            const filter = request.variables?.request?.filter ?? {};
            recorder.filters.push(filter);
            return route.fulfill({
                json: { data: { posts: { items: posts(filter), pageInfo: { next: null, prev: null } } } },
            });
        }
        return route.fulfill({ status: 404, json: { errors: [{ message: 'not stubbed in the hermetic suite' }] } });
    });
}

function collectPageErrors(page: Page) {
    const errors: string[] = [];
    // Unstubbed backend reads reject with the stub's message; only other errors fail the test.
    page.on('pageerror', (error) => {
        if (!error.message.includes('not stubbed in the hermetic suite')) errors.push(error.message);
    });
    return errors;
}

/** Every Home / Profile Takes query: Firefly app, the six type tags, top-level and quotes only. */
function expectTakesFilter(filter: PostsFilter | undefined) {
    expect(filter?.apps?.map((app) => app.toLowerCase())).toEqual([FIREFLY_APP.toLowerCase()]);
    expect(filter?.metadata?.tags?.oneOf).toEqual(TAKE_TYPE_TAGS);
    expect(filter?.postTypes).toEqual(['ROOT', 'QUOTE']);
}

async function expectSixTakeCells(page: Page, label: string, screenshotPrefix: string) {
    for (const kind of SIX_KINDS) {
        const cell = page.locator('article[data-href]', { hasText: `${label} ${kind} take.` });
        await expect(cell, kind).toBeVisible({ timeout: 30_000 });
        await expect(cell.getByTestId(TEST_IDS[kind] ?? ''), kind).toBeVisible({ timeout: 30_000 });
        await cell.screenshot({ path: `.ff-task/FW-8380/verification/${screenshotPrefix}-${kind}.png` });
    }
}

async function signIn(page: Page, baseURL: string | undefined) {
    // The proxy routes signed-out document requests for /following to /signup by this cookie.
    await page.context().addCookies([{ name: 'firefly_session_hint', value: '1', url: baseURL, sameSite: 'Lax' }]);
}

test.use({ viewport: { width: 1280, height: 2400 } });

test.describe('Home Takes', () => {
    test('For you lists Takes by high-score authors, one cell per context type', async ({ page }) => {
        const errors = collectPageErrors(page);
        const recorder = createRecorder();
        await stubTakes(page, recorder, { posts: () => sixTakes('Discover') });
        await page.goto('/takes');

        const pill = page.getByRole('link', { name: 'Takes', exact: true });
        await pill
            .first()
            .waitFor({ timeout: 60_000 })
            .catch(() => undefined);
        test.skip(!(await pill.count()), 'Takes need NEXT_PUBLIC_TRADING_COMMENTS enabled');
        await expect(pill.first()).toHaveAttribute('aria-current', 'page');

        await expectSixTakeCells(page, 'Discover', 'home-discover');
        expectTakesFilter(recorder.filters[0]);
        expect(recorder.filters[0]?.accountScore).toBeUndefined();
        expect(recorder.filters[0]?.authors).toBeUndefined();

        await page.screenshot({ path: '.ff-task/FW-8380/verification/home-discover-takes.png', fullPage: true });
        expect(errors, `client pageerror(s):\n${errors.join('\n')}`).toHaveLength(0);
    });

    test('For you shows the empty state when Lens returns no Takes', async ({ page }) => {
        const recorder = createRecorder();
        await stubTakes(page, recorder, { posts: () => [] });
        await page.goto('/takes');
        const pill = page.getByRole('link', { name: 'Takes', exact: true });
        await pill
            .first()
            .waitFor({ timeout: 60_000 })
            .catch(() => undefined);
        test.skip(!(await pill.count()), 'Takes need NEXT_PUBLIC_TRADING_COMMENTS enabled');

        await expect(page.getByText('No Takes yet')).toBeVisible({ timeout: 30_000 });
        await page.screenshot({ path: '.ff-task/FW-8380/verification/home-discover-takes-empty.png' });
    });

    test('Following lists Takes by the Lens accounts of followed wallets', async ({ page, baseURL }) => {
        const errors = collectPageErrors(page);
        const recorder = createRecorder();
        const followed = [AUTHORS[0].account.toUpperCase().replace('0X', '0x'), AUTHORS[1].account];
        await stubTakes(page, recorder, { posts: () => sixTakes('Following'), followingAuthors: followed });
        await signIn(page, baseURL);
        await page.goto('/following/takes');

        const pill = page.getByRole('link', { name: 'Takes', exact: true });
        await pill
            .first()
            .waitFor({ timeout: 60_000 })
            .catch(() => undefined);
        test.skip(!(await pill.count()), 'Takes need NEXT_PUBLIC_TRADING_COMMENTS enabled');
        await expect(pill.first()).toHaveAttribute('aria-current', 'page');

        await expectSixTakeCells(page, 'Following', 'home-following');
        expect(recorder.followingAuthorsRequests).toBeGreaterThan(0);
        expectTakesFilter(recorder.filters[0]);
        expect(recorder.filters[0]?.authors).toEqual([AUTHORS[0].account, AUTHORS[1].account]);
        expect(recorder.filters[0]?.accountScore).toBeUndefined();

        await page.screenshot({ path: '.ff-task/FW-8380/verification/home-following-takes.png', fullPage: true });
        expect(errors, `client pageerror(s):\n${errors.join('\n')}`).toHaveLength(0);
    });

    test('Following without followed Lens accounts shows the empty state and skips Lens', async ({ page, baseURL }) => {
        const recorder = createRecorder();
        await stubTakes(page, recorder, { posts: () => sixTakes('Unexpected'), followingAuthors: [] });
        await signIn(page, baseURL);
        await page.goto('/following/takes');
        const pill = page.getByRole('link', { name: 'Takes', exact: true });
        await pill
            .first()
            .waitFor({ timeout: 60_000 })
            .catch(() => undefined);
        test.skip(!(await pill.count()), 'Takes need NEXT_PUBLIC_TRADING_COMMENTS enabled');

        await expect(page.getByText('No Takes from people you follow yet')).toBeVisible({ timeout: 30_000 });
        expect(recorder.filters).toHaveLength(0);
        await page.screenshot({ path: '.ff-task/FW-8380/verification/home-following-takes-empty.png' });
    });

    test('a signed-out visit to Following Takes goes to sign-up like the other Following tabs', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        await page.goto('/following/takes');
        await expect(page).toHaveURL(/\/signup\?next=%2Ffollowing%2Ftakes/, { timeout: 60_000 });
        await context.close();
    });

    test('a page of 20 mixed Takes batches the live badge lookups', async ({ page }) => {
        test.setTimeout(120_000);
        await page.setViewportSize({ width: 1280, height: 9000 });
        const recorder = createRecorder();
        await stubTakes(page, recorder, { posts: () => mixedTakes('Mixed') });
        await page.goto('/takes');
        const pill = page.getByRole('link', { name: 'Takes', exact: true });
        await pill
            .first()
            .waitFor({ timeout: 60_000 })
            .catch(() => undefined);
        test.skip(!(await pill.count()), 'Takes need NEXT_PUBLIC_TRADING_COMMENTS enabled');

        await expect(page.locator('article[data-href]', { hasText: 'Mixed' })).toHaveCount(20, { timeout: 30_000 });
        await page.waitForLoadState('networkidle');
        // 20 Takes by 4 authors: 8 perps, 6 polymarket, 3 token and 3 swap (no badge) Takes. Unique
        // author + target pairs: 4 perps (one dex), 4 polymarket (one event), 2 token.
        console.log(`[badge requests] ${JSON.stringify(recorder.badge)}`);
        expect(recorder.badge.profileInfo).toBe(1);
        expect(recorder.badge.portfolio).toBe(1);
        expect(recorder.badge.clearinghouse).toBe(4);
        expect(recorder.badge.positions).toBe(4);
        expect(recorder.badge.tokens).toBe(1);
    });
});

test.describe('Firefly profile Takes', () => {
    test("lists the Takes of the account's Firefly Lens account", async ({ page }) => {
        const errors = collectPageErrors(page);
        const recorder = createRecorder();
        await stubTakes(page, recorder, { posts: () => sixTakes('Profile') });
        const response = await page.goto(`/profile/firefly/${PROFILE_UID}/takes`);
        test.skip(response?.status() === 404, 'the dev server cannot reach the Firefly profile API');

        const tab = page.getByRole('link', { name: 'Takes', exact: true });
        await tab
            .first()
            .waitFor({ timeout: 60_000 })
            .catch(() => undefined);
        test.skip(!(await tab.count()), 'Takes need NEXT_PUBLIC_TRADING_COMMENTS enabled');
        await expect(tab.first()).toHaveAttribute('aria-current', 'page');

        await expectSixTakeCells(page, 'Profile', 'profile');
        expectTakesFilter(recorder.filters[0]);
        expect(recorder.filters[0]?.authors).toEqual([PROFILE_LENS_ACCOUNT]);
        expect(recorder.filters[0]?.accountScore).toBeUndefined();

        await page.screenshot({ path: '.ff-task/FW-8380/verification/profile-takes.png', fullPage: true });
        expect(errors, `client pageerror(s):\n${errors.join('\n')}`).toHaveLength(0);
    });

    test('shows the empty state for an account without a Firefly Lens account', async ({ page }) => {
        const recorder = createRecorder();
        await stubTakes(page, recorder, { posts: () => sixTakes('Unexpected') });
        const response = await page.goto(`/profile/firefly/${PROFILE_WITHOUT_LENS_UID}/takes`);
        test.skip(response?.status() === 404, 'the dev server cannot reach the Firefly profile API');
        const tab = page.getByRole('link', { name: 'Takes', exact: true });
        await tab
            .first()
            .waitFor({ timeout: 60_000 })
            .catch(() => undefined);
        test.skip(!(await tab.count()), 'Takes need NEXT_PUBLIC_TRADING_COMMENTS enabled');

        await expect(page.getByText('No Takes yet')).toBeVisible({ timeout: 30_000 });
        expect(recorder.filters).toHaveLength(0);
        await page.screenshot({ path: '.ff-task/FW-8380/verification/profile-takes-empty.png' });
    });
});
