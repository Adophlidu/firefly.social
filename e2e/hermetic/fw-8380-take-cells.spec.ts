import { type Page, type Route } from '@playwright/test';

import { expect, test } from './fixtures';

/**
 * FW-8380: the Take cell on a detail-page Takes tab. The perps page's Lens query is stubbed with
 * one Take of each LTP-1 context type; each renders its quoted card and the four Take actions
 * (Comment, Like, Tips, Share). Needs NEXT_PUBLIC_TRADING_COMMENTS and NEXT_PUBLIC_PERPS_FEATURES
 * enabled on the dev server; the test skips when the Takes tab is not there.
 */

const FIREFLY_APP = '0x2F205D5bbDB60c170adF81Fb6C0F2F79331f3fAE';
const WALLET = '0x368a9c423d0ce3d9887950125b1db4bb306c1b7d';
const IMAGE =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const NOW_SECONDS = Math.floor(Date.now() / 1000);
const HOUR_AGO = new Date(Date.now() - 3600 * 1000).toISOString();
const EVENT_SLUG = 'israel-iraq';
const CONDITION_ID = '0x' + 'c'.repeat(64);
const USDC = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';
const WETH = '0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2';
const TX = '0x' + '1'.repeat(64);
const TX2 = '0x' + '2'.repeat(64);
const TX3 = '0x' + '3'.repeat(64);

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

const TEST_IDS: Record<TakeKind, string> = {
    'perps-trade': 'take-card-perps-trade',
    'perps-market': 'take-card-perps-market',
    'prediction-market': 'take-card-polymarket-market',
    'prediction-trade': 'take-card-polymarket-trade',
    swap: 'take-card-token-swap',
    token: 'take-card-onchain-asset',
    'token-native': 'take-card-onchain-asset',
    'perps-increased': 'take-card-perps-trade',
    'perps-reduced': 'take-card-perps-trade',
};

function lensPost(kind: TakeKind, index: number) {
    const attributes = [{ key: 'ltp1.context', value: JSON.stringify({ version: '1.0', contexts: [CONTEXTS[kind]] }) }];
    if (kind === 'perps-trade') {
        attributes.push({
            key: 'firefly.position',
            value: JSON.stringify({
                schema: 1,
                kind: 'perps',
                coin: 'BTC',
                leverage: 10,
                side: 'long',
                usdValue: 7000,
            }),
        });
    }
    const author = {
        address: `0x${String(index + 1).repeat(40)}`,
        owner: `0x${String(index + 1).repeat(40)}`,
        username: {
            localName: `taker${index}`,
            namespace: '0x1aA55B9042f08f45825dC4b651B64c9F98Af4615',
            value: `lens/taker${index}`,
        },
        metadata: { name: `Taker ${index}`, bio: null, picture: IMAGE, attributes: [] },
        operations: null,
        hasSubscribed: false,
    };
    return {
        __typename: 'Post',
        id: String(9000 + index),
        author,
        slug: `take-${kind}`,
        isEdited: false,
        isDeleted: false,
        timestamp: HOUR_AGO,
        contentUri: '',
        feed: { address: '0xcB5E109FFC0E15565082d78E68dDDf2573703580', group: null },
        app: { address: FIREFLY_APP, metadata: { name: 'Firefly' } },
        metadata: {
            __typename: 'TextOnlyMetadata',
            content: `Comment on the ${kind} take.`,
            locale: 'en-US',
            tags: ['ltp1', 'ltp1/entity/BTC'],
            attributes,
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

const KINDS = Object.keys(CONTEXTS) as TakeKind[];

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

async function stubTakes(page: Page) {
    const notStubbed = (route: Route) =>
        route.fulfill({ status: 404, json: { code: 404, error: ['not stubbed in the hermetic suite'] } });
    await page.route('https://api.firefly.land/**', notStubbed);
    await page.route('https://api-dev.firefly.land/**', notStubbed);
    await page.route('https://firefly.r2d2.to/**', notStubbed);
    await page.routeWebSocket(/hyperliquid\.xyz/, () => {});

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
    await page.route('https://api.hyperliquid.xyz/info', (route) =>
        route.fulfill({ json: hyperliquidInfo(route.request().postDataJSON() ?? {}) }),
    );
    await page.route('https://api.lens.xyz/graphql', async (route) => {
        const body = route.request().postDataJSON() as { operationName?: string };
        if (body.operationName === 'FireflyLensPosts') {
            return route.fulfill({
                json: { data: { posts: { items: KINDS.map(lensPost), pageInfo: { next: null, prev: null } } } },
            });
        }
        if (body.operationName === 'FireflyLensPostReferences') {
            return route.fulfill({
                json: { data: { postReferences: { items: [], pageInfo: { next: null, prev: null } } } },
            });
        }
        return route.fulfill({ status: 404, json: { errors: [{ message: 'not stubbed in the hermetic suite' }] } });
    });
}

test.use({ viewport: { width: 1280, height: 2400 } });

test('the perps Takes tab renders a Take cell for every context type', async ({ page }) => {
    const pageErrors: string[] = [];
    // Unstubbed backend reads (perps categories, token stats) reject with the stub's message;
    // only other errors fail the test.
    page.on('pageerror', (error) => {
        if (!error.message.includes('not stubbed in the hermetic suite')) pageErrors.push(error.message);
    });

    await stubTakes(page);
    await page.goto('/perpetuals/BTC');

    const tab = page.getByRole('tab', { name: 'Takes' });
    await tab.waitFor({ timeout: 60_000 }).catch(() => undefined);
    test.skip(!(await tab.count()), 'Takes need NEXT_PUBLIC_TRADING_COMMENTS + NEXT_PUBLIC_PERPS_FEATURES enabled');
    await tab.click();

    await expect(page.getByRole('button', { name: 'Share your take…' })).toBeVisible();

    for (const kind of KINDS) {
        const cell = page.locator('article[data-href]', { hasText: `Comment on the ${kind} take.` });
        await expect(cell, kind).toBeVisible({ timeout: 30_000 });
        await expect(cell.getByTestId(TEST_IDS[kind]), kind).toBeVisible({ timeout: 30_000 });
        // Comment, Like (with count), Tips and Share; no repost, collect or bookmark.
        await expect(cell.locator('footer button, footer [role="button"]').first(), kind).toBeVisible();
        await expect(cell.locator('footer'), kind).toContainText('1');
        await expect(
            cell.locator('footer').getByRole('button', { name: /repost|mirror|collect|bookmark/i }),
            kind,
        ).toHaveCount(0);
        await cell.screenshot({ path: `.ff-task/FW-8380/verification/take-${kind}.png` });
    }

    const perpsTrade = page
        .locator('article[data-href]', { hasText: 'Comment on the perps-trade take.' })
        .getByTestId('take-card-perps-trade');
    await expect(perpsTrade).toContainText('Opened');
    await expect(perpsTrade).toContainText('10x Long');
    await expect(perpsTrade).toContainText('at $62,331');
    await expect(page.getByTestId('take-card-polymarket-trade')).toContainText('Bought');
    await expect(page.getByTestId('take-card-polymarket-trade')).toContainText(MARKET_INFO.title);
    await expect(page.getByTestId('take-card-perps-market')).toContainText('ETH-USDC');
    await expect(page.getByTestId('take-card-perps-market')).toContainText('25x');
    await expect(page.getByTestId('take-card-token-swap')).toContainText('Bought');
    await expect(page.getByTestId('take-card-token-swap')).toContainText('Uniswap');
    await expect(page.getByTestId('take-card-polymarket-market')).toContainText('Yes 89.9¢');
    const native = page.locator('article[data-href]', { hasText: 'Comment on the token-native take.' });
    await expect(native.getByTestId('take-card-onchain-asset')).toContainText('ETH');
    await expect(native.getByRole('button', { name: 'Swap' })).toBeVisible();
    await expect(page.locator('article[data-href]', { hasText: 'Comment on the token take.' })).toContainText('USDC');
    await expect(page.locator('article[data-href]', { hasText: 'Comment on the perps-increased take.' })).toContainText(
        'Increased',
    );
    await expect(page.locator('article[data-href]', { hasText: 'Comment on the perps-reduced take.' })).toContainText(
        'Reduced',
    );

    await page.screenshot({ path: '.ff-task/FW-8380/verification/perps-takes-tab.png', fullPage: true });

    expect(pageErrors, `client pageerror(s):\n${pageErrors.join('\n')}`).toHaveLength(0);
});
