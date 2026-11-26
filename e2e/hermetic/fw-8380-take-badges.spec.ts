import { type Page, type Route } from '@playwright/test';

import { expect, test } from './fixtures';
import { requireTakes } from './takes';

/**
 * FW-8380: the live author badge on Take cells. The perps page's Takes tab is stubbed with Takes
 * of each family by different authors; the four live sources (Firefly wallet lookup, Polymarket
 * proxy + positions, Hyperliquid clearinghouse state, muti-chain balances) are stubbed per author.
 * Needs NEXT_PUBLIC_TRADING_COMMENTS and NEXT_PUBLIC_PERPS_FEATURES on the server
 * (`requireTakes`); a missing Takes tab fails the test.
 */

const FIREFLY_APP = '0x2F205D5bbDB60c170adF81Fb6C0F2F79331f3fAE';
const IMAGE =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const HOUR_AGO = new Date(Date.now() - 3600 * 1000).toISOString();
const USDC = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';
const NATIVE = '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee';
const EVENT_ID = '31552';

/** Lens account → its Firefly (Privy) EVM wallet; `null` = no Firefly wallet. */
const AUTHORS = {
    perps: { account: `0x${'a'.repeat(40)}`, wallet: `0x${'1'.repeat(40)}` },
    prediction: { account: `0x${'b'.repeat(40)}`, wallet: `0x${'2'.repeat(40)}` },
    holder: { account: `0x${'c'.repeat(40)}`, wallet: `0x${'3'.repeat(40)}` },
    dust: { account: `0x${'d'.repeat(40)}`, wallet: `0x${'4'.repeat(40)}` },
    snapshot: { account: `0x${'e'.repeat(40)}`, wallet: null },
    empty: { account: `0x${'f'.repeat(40)}`, wallet: `0x${'6'.repeat(40)}` },
    /** Has a wallet, but its live lookup fails: the only case the snapshot stands in for. */
    failing: { account: `0x${'9'.repeat(40)}`, wallet: `0x${'7'.repeat(40)}` },
} as const;
type AuthorKey = keyof typeof AUTHORS;
const PROXY = `0x${'5'.repeat(40)}`;

const MARKET_INFO = {
    id: EVENT_ID,
    slug: 'eng-fra',
    title: 'England vs France',
    icon: IMAGE,
    version: 'v1',
    gameId: '',
};

const CONTEXTS = {
    perpsLong: {
        type: 'hyperliquid-perp-market',
        id: 'hyperliquid:mainnet:perp:0',
        platform: 'hyperliquid',
        categories: ['derivatives/perpetuals'],
        asset: 0,
        market: { name: 'BTC' },
    },
    perpsShort: {
        type: 'hyperliquid-perp-market',
        id: 'hyperliquid:mainnet:perp:1',
        platform: 'hyperliquid',
        categories: ['derivatives/perpetuals'],
        asset: 1,
        market: { name: 'ETH' },
    },
    prediction: {
        type: 'polymarket-market',
        id: `polymarket:event:${EVENT_ID}`,
        platform: 'polymarket',
        categories: ['prediction-market'],
        data: { market: MARKET_INFO },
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
    native: {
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
} as const;
type ContextKey = keyof typeof CONTEXTS;

const SNAPSHOT_ATTRIBUTE = {
    key: 'firefly.position',
    value: JSON.stringify({ schema: 1, kind: 'perps', coin: 'ETH', leverage: 5, side: 'short', usdValue: 1200 }),
};

/** [label, context, author, carries a snapshot]. */
const TAKES: Array<[string, ContextKey, AuthorKey, boolean]> = [
    ['perps-long', 'perpsLong', 'perps', false],
    ['perps-short', 'perpsShort', 'perps', false],
    ['prediction', 'prediction', 'prediction', false],
    ['token-holder', 'token', 'holder', false],
    ['token-dust', 'native', 'dust', false],
    ['snapshot', 'perpsShort', 'snapshot', true],
    ['snapshot-error', 'perpsShort', 'failing', true],
    // An ETH snapshot on a BTC Take: about another coin, so it never stands in.
    ['snapshot-mismatch', 'perpsLong', 'failing', true],
    ['no-position', 'perpsLong', 'empty', false],
];
const REPLY_PARENT = 'token-holder';

function author(key: AuthorKey, name: string) {
    const { account } = AUTHORS[key];
    return {
        address: account,
        owner: account,
        username: { localName: name, namespace: '0x1aA55B9042f08f45825dC4b651B64c9F98Af4615', value: `lens/${name}` },
        metadata: { name, bio: null, picture: IMAGE, attributes: [] },
        operations: null,
        hasSubscribed: false,
    };
}

function lensPost(
    id: string,
    content: string,
    authorKey: AuthorKey,
    attributes: Array<{ key: string; value: string }>,
) {
    return {
        __typename: 'Post',
        id,
        author: author(authorKey, `${authorKey}er`),
        slug: `post-${id}`,
        isEdited: false,
        isDeleted: false,
        timestamp: HOUR_AGO,
        contentUri: '',
        feed: { address: '0xcB5E109FFC0E15565082d78E68dDDf2573703580', group: null },
        app: { address: FIREFLY_APP, metadata: { name: 'Firefly' } },
        metadata: { __typename: 'TextOnlyMetadata', content, locale: 'en-US', tags: ['ltp1'], attributes },
        mentions: [],
        stats: { bookmarks: 0, comments: 0, reposts: 0, quotes: 0, collects: 0, upvotes: 1 },
        operations: null,
        actions: [],
        root: null,
        quoteOf: null,
        commentOn: null,
    };
}

function takePost([label, contextKey, authorKey, hasSnapshot]: (typeof TAKES)[number], index: number) {
    const attributes = [
        { key: 'ltp1.context', value: JSON.stringify({ version: '1.0', contexts: [CONTEXTS[contextKey]] }) },
    ];
    if (hasSnapshot) attributes.push(SNAPSHOT_ATTRIBUTE);
    return lensPost(String(9100 + index), `Badge take ${label}.`, authorKey, attributes);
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

function hyperliquidInfo(body: { type?: string; user?: string }) {
    switch (body.type) {
        case 'allPerpMetas':
            return [{ universe: PERPS_UNIVERSE, marginTables: [], collateralToken: 0 }];
        case 'metaAndAssetCtxs':
            return [{ universe: PERPS_UNIVERSE, marginTables: [] }, [ASSET_CTX, ASSET_CTX]];
        case 'candleSnapshot':
            return [];
        case 'clearinghouseState':
            return {
                assetPositions:
                    body.user === AUTHORS.perps.wallet
                        ? [
                              {
                                  type: 'oneWay',
                                  position: {
                                      coin: 'BTC',
                                      szi: '0.11',
                                      positionValue: '7000.2',
                                      leverage: { value: 10 },
                                  },
                              },
                              {
                                  type: 'oneWay',
                                  position: {
                                      coin: 'ETH',
                                      szi: '-0.6',
                                      positionValue: '1480',
                                      leverage: { value: 40 },
                                  },
                              },
                          ]
                        : [],
            };
        default:
            return null;
    }
}

function tokenAsset(wallet: string, tokenAddress: string, symbol: string, balance: string, tokenPrice: string) {
    return {
        hide: false,
        chainIndex: '1',
        name: symbol,
        symbol,
        tokenLogoUrl: IMAGE,
        tokenAddress,
        address: wallet,
        balance,
        tokenPrice,
        tokenType: '1',
        isRiskToken: false,
        decimals: '18',
    };
}

/** Requests the badge sources received, for the batching assertions. */
interface SourceCounts {
    profileInfo: number;
    profileInfoAccounts: string[][];
    portfolio: number;
    positions: number;
    clearinghouse: number;
    tokens: number;
}

async function stubTakes(page: Page, counts: SourceCounts) {
    const notStubbed = (route: Route) =>
        route.fulfill({ status: 404, json: { code: 404, error: ['not stubbed in the hermetic suite'] } });
    await page.route('https://api.firefly.land/**', notStubbed);
    await page.route('https://api-dev.firefly.land/**', notStubbed);
    await page.route('https://firefly.r2d2.to/**', notStubbed);
    await page.routeWebSocket(/hyperliquid\.xyz/, () => {});

    await page.route('**/v2/wallet/profileinfo/list', async (route) => {
        const body = route.request().postDataJSON() as { lensProfileId?: string[] };
        if (!body.lensProfileId) return notStubbed(route);
        counts.profileInfo += 1;
        counts.profileInfoAccounts.push(body.lensProfileId);
        const profiles = Object.values(AUTHORS).map(({ account, wallet }) => ({
            [account]: wallet
                ? { walletProfiles: [{ address: wallet, dataSource: 'privy' }], solanaWalletProfiles: [] }
                : null,
        }));
        return route.fulfill({ json: { code: 0, data: { lensProfileId: profiles } } });
    });
    await page.route('**/v1/bets/portfolio', (route) => {
        counts.portfolio += 1;
        const { wallet } = route.request().postDataJSON() as { wallet: string[] };
        return route.fulfill({
            json: {
                code: 0,
                data: {
                    result: wallet
                        .filter((w) => w === AUTHORS.prediction.wallet)
                        .map((w) => ({ platform: 'polymarket', wallet: w, proxy: PROXY })),
                },
            },
        });
    });
    await page.route('**/v3/polymarket/current/positions**', (route) => {
        counts.positions += 1;
        const row = (conditionId: string, title: string, outcome: string, index: number, value: number) => ({
            proxy_wallet: PROXY,
            condition_id: conditionId,
            event_id: EVENT_ID,
            title,
            outcome,
            outcome_index: index,
            current_value: value,
            redeemable: false,
        });
        return route.fulfill({
            json: {
                code: 0,
                data: {
                    result: [
                        row(`0x${'7'.repeat(64)}`, 'Total: O/U 2.5', 'Over', 0, 50),
                        row(`0x${'6'.repeat(64)}`, 'Moneyline', 'ENG', 0, 100),
                        { ...row(`0x${'8'.repeat(64)}`, 'Resolved', 'Yes', 0, 900), redeemable: true },
                    ],
                    next_cursor: null,
                },
            },
        });
    });
    await page.route('**/swap/wallet/asset/muti-chain**', (route) => {
        counts.tokens += 1;
        return route.fulfill({
            json: {
                code: 0,
                data: {
                    code: '0',
                    data: {
                        tokenAssets: [
                            tokenAsset(AUTHORS.holder.wallet, USDC, 'USDC', '8000.5', '0.9995'),
                            tokenAsset(AUTHORS.dust.wallet, NATIVE, 'ETH', '0.0001', '2463'),
                        ],
                    },
                },
            },
        });
    });
    await page.route('https://api.hyperliquid.xyz/info', (route) => {
        const body = (route.request().postDataJSON() ?? {}) as { type?: string; user?: string };
        if (body.type === 'clearinghouseState' && body.user === AUTHORS.failing.wallet) {
            return route.fulfill({ status: 500, json: { error: 'hermetic: failing lookup' } });
        }
        const authorWallets: Array<string | null> = Object.values(AUTHORS).map((a) => a.wallet);
        if (body.type === 'clearinghouseState' && authorWallets.includes(body.user ?? '')) counts.clearinghouse += 1;
        return route.fulfill({ json: hyperliquidInfo(body) });
    });

    const takes = TAKES.map(takePost);
    const parent = takes[TAKES.findIndex(([label]) => label === REPLY_PARENT)];
    const reply = lensPost('9200', 'Badge reply under the holder take.', 'holder', []);
    await page.route('https://api.lens.xyz/graphql', async (route) => {
        const body = route.request().postDataJSON() as { operationName?: string; variables?: unknown };
        if (body.operationName === 'FireflyLensPosts') {
            return route.fulfill({ json: { data: { posts: { items: takes, pageInfo: { next: null, prev: null } } } } });
        }
        if (body.operationName === 'FireflyLensPostReferences') {
            const items = JSON.stringify(body.variables).includes(parent.id) ? [reply] : [];
            return route.fulfill({
                json: { data: { postReferences: { items, pageInfo: { next: null, prev: null } } } },
            });
        }
        return route.fulfill({ status: 404, json: { errors: [{ message: 'not stubbed in the hermetic suite' }] } });
    });
}

test.use({ viewport: { width: 1280, height: 2400 } });
test.beforeEach(requireTakes);

test('Take cells show the author live position badge', async ({ page }) => {
    const counts: SourceCounts = {
        profileInfo: 0,
        profileInfoAccounts: [],
        portfolio: 0,
        positions: 0,
        clearinghouse: 0,
        tokens: 0,
    };
    await stubTakes(page, counts);
    await page.goto('/perpetuals/BTC');

    const tab = page.getByRole('tab', { name: 'Takes' });
    await expect(tab).toBeVisible({ timeout: 30_000 });
    await tab.click();

    const cell = (label: string) => page.locator('article[data-href]', { hasText: `Badge take ${label}.` });
    const header = (label: string) => cell(label).locator('address').first();
    const shoot = (label: string, path: string) =>
        header(label).screenshot({ path: `.ff-task/FW-8380/verification/badge-${path}.png` });

    await expect(header('perps-long')).toContainText('10x Long - $7,000', { timeout: 30_000 });
    await shoot('perps-long', 'perps-long');
    await expect(header('perps-short')).toContainText('40x Short - $1,480');
    await shoot('perps-short', 'perps-short');

    await expect(header('token-holder')).toContainText('$7,996');
    await shoot('token-holder', 'token-value');
    await expect(header('token-dust')).toContainText('0.0001 ETH');
    await shoot('token-dust', 'token-dust');

    // A failed lookup: the publish-time snapshot stands in, in the live badge's single-pill format.
    await expect(header('snapshot-error')).toContainText('5x Short - $1,200', { timeout: 30_000 });
    await shoot('snapshot-error', 'snapshot-fallback');
    // The same failed lookup with a snapshot about another coin: no badge.
    await expect(cell('snapshot-mismatch')).toBeVisible();
    await expect(header('snapshot-mismatch')).not.toContainText('Short');
    await shoot('snapshot-mismatch', 'snapshot-mismatch');
    // No Firefly wallet is a resolved answer: no badge, whatever the post's snapshot claims.
    await expect(cell('snapshot')).toBeVisible();
    await expect(header('snapshot')).not.toContainText('Short');
    await shoot('snapshot', 'snapshot-no-wallet');

    // Two positions: the largest shows, the ▾ opens all of them, and clicking does not navigate.
    const prediction = header('prediction').getByRole('button', { name: 'All positions' });
    await expect(prediction).toContainText('ENG - $100');
    await shoot('prediction', 'prediction-multi');
    const url = page.url();
    await prediction.click();
    const menu = page.getByRole('menu');
    await expect(menu).toContainText('Moneyline');
    await expect(menu).toContainText('ENG - $100');
    await expect(menu).toContainText('Over - $50');
    await expect(menu).not.toContainText('Resolved');
    expect(page.url()).toBe(url);
    await menu.screenshot({ path: '.ff-task/FW-8380/verification/badge-prediction-popover.png' });
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();

    // A reply under a Take shows the same badge in its header.
    await cell(REPLY_PARENT).getByRole('button', { name: '1 Reply' }).click();
    const reply = page.locator('article[data-href]', { hasText: 'Badge reply under the holder take.' });
    await expect(reply.locator('address').first()).toContainText('$7,996');
    await reply.locator('address').first().screenshot({ path: '.ff-task/FW-8380/verification/badge-reply.png' });

    // One wallet lookup for every author on screen; one proxy lookup for all EVM wallets.
    expect(counts.profileInfo).toBe(1);
    expect(new Set(counts.profileInfoAccounts[0])).toEqual(new Set(Object.values(AUTHORS).map((a) => a.account)));
    expect(counts.portfolio).toBe(1);
    expect(counts.positions).toBe(1);
    // The perps author's BTC and ETH Takes share one read; the author without positions makes the second.
    expect(counts.clearinghouse).toBe(2);
    expect(counts.tokens).toBe(1);

    await page.screenshot({ path: '.ff-task/FW-8380/verification/badge-takes-tab.png', fullPage: true });
});

test('the Takes filter keeps only authors with a position', async ({ page }) => {
    const counts: SourceCounts = {
        profileInfo: 0,
        profileInfoAccounts: [],
        portfolio: 0,
        positions: 0,
        clearinghouse: 0,
        tokens: 0,
    };
    await stubTakes(page, counts);
    await page.goto('/perpetuals/BTC');

    const tab = page.getByRole('tab', { name: 'Takes' });
    await expect(tab).toBeVisible({ timeout: 30_000 });
    await tab.click();

    const cell = (label: string) => page.locator('article[data-href]', { hasText: `Badge take ${label}.` });
    await expect(cell('no-position')).toBeVisible({ timeout: 30_000 });

    await page.getByRole('button', { name: 'Filter' }).click();
    const panel = page.locator('[id^="headlessui-popover-panel"]');
    const toggle = panel.getByRole('switch', { name: 'Only users with positions' });
    await toggle.click();
    await expect(toggle).toBeChecked();
    // Let the thumb finish sliding before the screenshot.
    await page.waitForTimeout(300);
    await panel.screenshot({ path: '.ff-task/FW-8380/verification/filter-perps-popover.png' });

    await expect(cell('no-position')).toBeHidden();
    // An author without a Firefly wallet has no position, even with a snapshot on the post.
    await expect(cell('snapshot')).toBeHidden();
    // A failed lookup keeps a post only on a snapshot about the Take's own coin.
    await expect(cell('snapshot-mismatch')).toBeHidden();
    for (const label of ['perps-long', 'perps-short', 'prediction', 'token-holder', 'token-dust', 'snapshot-error']) {
        await expect(cell(label), label).toBeVisible();
    }

    // Perps pages filter by the switch only: no selector in the panel.
    await expect(panel.getByRole('switch')).toHaveCount(1);
    await expect(panel.getByRole('button')).toHaveCount(0);

    await page.screenshot({ path: '.ff-task/FW-8380/verification/filter-perps-applied.png', fullPage: true });
});
