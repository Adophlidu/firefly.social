import { type Locator, type Page, type Route } from '@playwright/test';

import { expect, test } from './fixtures';

/**
 * FW-8380 phone layout and list behaviour of Take cells, at a 390px viewport:
 * - the author name and the in-card trader name keep a readable width next to the badge and wallet;
 * - the quoted card starts at the body text's left edge;
 * - a list whose loaded pages show no Take offers "Load more" instead of the empty state;
 * - a reply that carries LTP-1 tags does not bring its parent Take into the list twice.
 * Needs NEXT_PUBLIC_TRADING_COMMENTS and NEXT_PUBLIC_PERPS_FEATURES enabled on the dev server; the
 * tests skip when the Takes surfaces are not there.
 */

const FIREFLY_APP = '0x2F205D5bbDB60c170adF81Fb6C0F2F79331f3fAE';
const IMAGE =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const HOUR_AGO = new Date(Date.now() - 3600 * 1000).toISOString();
const NOW_SECONDS = Math.floor(Date.now() / 1000);
const TX = `0x${'1'.repeat(64)}`;

const AUTHOR_NAME = 'An extremely long display name for a Take author';
const TRADER_NAME = 'Judd the perpetual futures trader';
/** Lens account → Firefly wallet; only `trader` holds a perps position. */
const AUTHORS = {
    trader: { account: `0x${'a'.repeat(40)}`, wallet: `0x${'1'.repeat(40)}` },
    empty: { account: `0x${'b'.repeat(40)}`, wallet: `0x${'2'.repeat(40)}` },
} as const;
type AuthorKey = keyof typeof AUTHORS;

const PERPS_MARKET = {
    type: 'hyperliquid-perp-market',
    id: 'hyperliquid:mainnet:perp:1',
    platform: 'hyperliquid',
    categories: ['derivatives/perpetuals'],
    asset: 1,
    market: { name: 'ETH' },
};
/** A perps fill by `wallet`; the trader row names it only when Firefly links a profile to the wallet. */
const perpsTrade = (wallet: string) => ({
    type: 'hyperliquid-perp-trade',
    id: `hyperliquid:mainnet:trade:${TX}`,
    platform: 'hyperliquid',
    categories: ['derivatives/perpetuals'],
    creatorIdentities: {
        wallet: { senderWallet: wallet },
        // Written by the Take's author, so never shown: the row reads the name from the wallet lookup.
        identities: { platform: 'firefly', id: '1', name: 'Name claimed by the author' },
    },
    data: {
        marketId: 'hyperliquid:mainnet:perp:0',
        coin: 'BTC',
        user: wallet,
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
});

interface LensPostOptions {
    id: string;
    content: string;
    author: AuthorKey;
    name?: string;
    context?: object | 'unreadable';
    commentOn?: object | null;
}

function lensPost({ id, content, author, name = `${author}er`, context, commentOn = null }: LensPostOptions) {
    const { account } = AUTHORS[author];
    const attributes =
        context === undefined
            ? []
            : [
                  {
                      key: 'ltp1.context',
                      value: context === 'unreadable' ? '{' : JSON.stringify({ version: '1.0', contexts: [context] }),
                  },
              ];
    return {
        __typename: 'Post',
        id,
        author: {
            address: account,
            owner: account,
            username: {
                localName: `${author}-${id}`,
                namespace: '0x1aA55B9042f08f45825dC4b651B64c9F98Af4615',
                value: `lens/${author}-${id}`,
            },
            metadata: { name, bio: null, picture: IMAGE, attributes: [] },
            operations: null,
            hasSubscribed: false,
        },
        slug: `post-${id}`,
        isEdited: false,
        isDeleted: false,
        timestamp: HOUR_AGO,
        contentUri: '',
        feed: { address: '0xcB5E109FFC0E15565082d78E68dDDf2573703580', group: null },
        app: { address: FIREFLY_APP, metadata: { name: 'Firefly' } },
        metadata: {
            __typename: 'TextOnlyMetadata',
            content,
            locale: 'en-US',
            tags: ['ltp1', 'ltp1/type/hyperliquid-perp-market', 'ltp1/entity/BTC'],
            attributes,
        },
        mentions: [],
        stats: { bookmarks: 0, comments: 0, reposts: 0, quotes: 0, collects: 0, upvotes: 1 },
        operations: null,
        actions: [],
        root: null,
        quoteOf: null,
        commentOn,
    };
}

type LensPost = ReturnType<typeof lensPost>;
interface PostsRequest {
    cursor?: string;
    filter?: { postTypes?: string[] };
}
interface PostsPage {
    items: LensPost[];
    next?: string;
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
                    body.user === AUTHORS.trader.wallet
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

async function stubTakes(
    page: Page,
    { posts, references = () => [] }: { posts: (request: PostsRequest) => PostsPage; references?: () => LensPost[] },
) {
    const notStubbed = (route: Route) =>
        route.fulfill({ status: 404, json: { code: 404, error: ['not stubbed in the hermetic suite'] } });
    await page.route('https://api.firefly.land/**', notStubbed);
    await page.route('https://api-dev.firefly.land/**', notStubbed);
    await page.route('https://firefly.r2d2.to/**', notStubbed);
    await page.routeWebSocket(/hyperliquid\.xyz/, () => {});

    await page.route('**/v2/wallet/profileinfo/list', async (route) => {
        const body = route.request().postDataJSON() as { lensProfileId?: string[]; walletAddress?: string[] };
        if (body.walletAddress) {
            // Only the trader's wallet has a linked Firefly account.
            const [address] = body.walletAddress;
            const linked =
                address?.toLowerCase() === AUTHORS.trader.wallet
                    ? { [address]: { account: { displayName: TRADER_NAME, avatar: IMAGE, accountID: '1' } } }
                    : {};
            return route.fulfill({ json: { code: 0, data: { walletAddress: [linked] } } });
        }
        if (!body.lensProfileId) return notStubbed(route);
        const profiles = Object.values(AUTHORS).map(({ account, wallet }) => ({
            [account]: { walletProfiles: [{ address: wallet, dataSource: 'privy' }], solanaWalletProfiles: [] },
        }));
        return route.fulfill({ json: { code: 0, data: { lensProfileId: profiles } } });
    });
    await page.route('https://api.hyperliquid.xyz/info', (route) =>
        route.fulfill({ json: hyperliquidInfo(route.request().postDataJSON() ?? {}) }),
    );
    await page.route('https://api.lens.xyz/graphql', async (route) => {
        const body = route.request().postDataJSON() as {
            operationName?: string;
            variables?: { request?: PostsRequest };
        };
        if (body.operationName === 'FireflyLensPosts') {
            const { items, next } = posts(body.variables?.request ?? {});
            return route.fulfill({
                json: { data: { posts: { items, pageInfo: { next: next ?? null, prev: null } } } },
            });
        }
        if (body.operationName === 'FireflyLensPostReferences') {
            return route.fulfill({
                json: { data: { postReferences: { items: references(), pageInfo: { next: null, prev: null } } } },
            });
        }
        return route.fulfill({ status: 404, json: { errors: [{ message: 'not stubbed in the hermetic suite' }] } });
    });
}

async function openPerpsTakes(page: Page) {
    await page.goto('/perpetuals/BTC');
    const tab = page.getByRole('tab', { name: 'Takes' });
    await tab.waitFor({ timeout: 60_000 }).catch(() => undefined);
    test.skip(!(await tab.count()), 'Takes need NEXT_PUBLIC_TRADING_COMMENTS + NEXT_PUBLIC_PERPS_FEATURES enabled');
    await tab.click();
}

async function box(locator: Locator) {
    const rect = await locator.boundingBox();
    if (!rect) throw new Error('element has no box');
    return rect;
}

/** Readable: at least this wide (or its whole text when shorter), and not overlapped by `other`. */
async function expectReadableBeside(name: Locator, other: Locator, minWidth: number) {
    const nameBox = await box(name);
    const otherBox = await box(other);
    const fullWidth = await name.evaluate((element) => element.scrollWidth);
    expect(nameBox.width).toBeGreaterThanOrEqual(Math.min(minWidth, fullWidth));
    const overlaps =
        nameBox.x < otherBox.x + otherBox.width &&
        otherBox.x < nameBox.x + nameBox.width &&
        nameBox.y < otherBox.y + otherBox.height &&
        otherBox.y < nameBox.y + nameBox.height;
    expect(overlaps).toBe(false);
}

const cell = (page: Page, text: string) => page.locator('article[data-href]', { hasText: text });

test.use({ viewport: { width: 390, height: 1600 } });

test('at 390px the author and trader names stay readable and the card lines up with the text', async ({ page }) => {
    await stubTakes(page, {
        posts: () => ({
            items: [
                lensPost({
                    id: '9301',
                    content: 'Layout take with a trade.',
                    author: 'trader',
                    name: AUTHOR_NAME,
                    context: perpsTrade(AUTHORS.trader.wallet),
                }),
                lensPost({
                    id: '9303',
                    content: 'Layout take with a trade by an unknown wallet.',
                    author: 'trader',
                    name: AUTHOR_NAME,
                    context: perpsTrade(AUTHORS.empty.wallet),
                }),
                lensPost({
                    id: '9302',
                    content: 'Layout take with a market.',
                    author: 'trader',
                    name: AUTHOR_NAME,
                    context: PERPS_MARKET,
                }),
            ],
        }),
    });
    await openPerpsTakes(page);

    for (const text of ['Layout take with a trade.', 'Layout take with a market.']) {
        const take = cell(page, text);
        const header = take.locator('address').first();
        const badge = header.getByText(/Long - \$7,000|Short - \$1,480/);
        await expect(badge, text).toBeVisible({ timeout: 30_000 });
        await expectReadableBeside(header.getByRole('link', { name: AUTHOR_NAME }), badge, 120);
        await expect(header.locator('time'), text).toBeVisible();

        const card = take.getByTestId('take-quoted-card');
        await expect(card, text).toBeVisible();
        const bodyText = take.getByText(text, { exact: true });
        expect(Math.abs((await box(card)).x - (await box(bodyText)).x), text).toBeLessThanOrEqual(1);
    }

    const trade = cell(page, 'Layout take with a trade.').getByTestId('take-card-perps-trade');
    await expectReadableBeside(
        trade.getByText(TRADER_NAME, { exact: true }),
        trade.getByTestId('take-card-action'),
        80,
    );

    // Without a linked profile the row shows the wallet alone, readable and clear of the action.
    const unknown = cell(page, 'Layout take with a trade by an unknown wallet.').getByTestId('take-card-perps-trade');
    const wallet = unknown.getByText(/^0x2222.*2222$/);
    await expect(wallet).toBeVisible();
    await expectReadableBeside(wallet, unknown.getByTestId('take-card-action'), 80);
    await expect(unknown.getByText('Name claimed by the author')).toHaveCount(0);

    // "24h Vol" stays on one line next to the volume figure.
    const volume = cell(page, 'Layout take with a market.').getByText('24h Vol', { exact: true });
    expect((await box(volume)).height).toBeLessThanOrEqual(24);
});

test('a Takes list whose loaded page shows nothing offers Load more instead of the empty state', async ({ page }) => {
    const cursors: Array<string | undefined> = [];
    await stubTakes(page, {
        posts: ({ cursor }) => {
            cursors.push(cursor);
            if (!cursor) {
                // Firefly-app posts with the type tags but no readable context are not Takes.
                const items = ['9401', '9402', '9403'].map((id) =>
                    lensPost({ id, content: `Unreadable take ${id}.`, author: 'empty', context: 'unreadable' }),
                );
                return { items, next: 'page-2' };
            }
            return {
                items: [
                    lensPost({
                        id: '9404',
                        content: 'Take on the next page.',
                        author: 'trader',
                        context: PERPS_MARKET,
                    }),
                ],
            };
        },
    });
    await page.goto('/takes');
    const pill = page.getByRole('link', { name: 'Takes', exact: true });
    await pill
        .first()
        .waitFor({ timeout: 60_000 })
        .catch(() => undefined);
    test.skip(!(await pill.count()), 'Takes need NEXT_PUBLIC_TRADING_COMMENTS enabled');

    const loadMore = page.getByRole('button', { name: 'Load more' });
    await expect(loadMore).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText('No Takes yet')).toBeHidden();
    expect(cursors).not.toContain('page-2');
    await loadMore.click();
    await expect(cell(page, 'Take on the next page.')).toBeVisible({ timeout: 30_000 });
    expect(cursors).toContain('page-2');
});

test('the filtered Takes tab keeps loading past its auto-fetch budget from Load more', async ({ page }) => {
    // Ten pages without a position holder, then the page with one; the filter loads five on its own.
    const LAST_PAGE = 11;
    const cursors: Array<string | undefined> = [];
    await stubTakes(page, {
        posts: ({ cursor }) => {
            cursors.push(cursor);
            const index = cursor ? Number(cursor.slice('page-'.length)) : 1;
            if (index === LAST_PAGE) {
                return {
                    items: [
                        lensPost({ id: '9599', content: 'Take by a holder.', author: 'trader', context: PERPS_MARKET }),
                    ],
                };
            }
            // A full screen per page, so the list footer does not pull the next page by itself.
            return {
                items: Array.from({ length: 10 }, (_, item) =>
                    lensPost({
                        id: String(9500 + index * 10 + item),
                        content: `Take without a position ${index}.${item}.`,
                        author: 'empty',
                        context: PERPS_MARKET,
                    }),
                ),
                next: `page-${index + 1}`,
            };
        },
    });
    await openPerpsTakes(page);
    await expect(cell(page, 'Take without a position 1.0.')).toBeVisible({ timeout: 30_000 });
    await expect(cell(page, 'Take by a holder.')).toHaveCount(0);
    // The unfiltered list loads a few pages while its footer is on screen; the cap must still be hit after.
    expect(cursors.length).toBeLessThanOrEqual(LAST_PAGE - 6);

    await page.getByRole('button', { name: 'Filter' }).click();
    const panel = page.locator('[id^="headlessui-popover-panel"]');
    await panel.getByRole('switch', { name: 'Only users with positions' }).click();
    await page.keyboard.press('Escape');

    const loadMore = page.getByRole('button', { name: 'Load more' });
    await expect(loadMore).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText('Be the first to share your take!')).toBeHidden();
    await loadMore.click();
    await expect(cell(page, 'Take by a holder.')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText('Be the first to share your take!')).toBeHidden();
});

test('a reply carrying LTP-1 tags does not list its parent Take twice', async ({ page }) => {
    const filters: PostsRequest['filter'][] = [];
    const parent = lensPost({ id: '9601', content: 'Parent take.', author: 'trader', context: PERPS_MARKET });
    const reply = lensPost({
        id: '9602',
        content: 'Tagged reply under the parent.',
        author: 'empty',
        context: PERPS_MARKET,
        commentOn: parent,
    });
    await stubTakes(page, {
        // Like Lens: without a postTypes filter the tagged reply matches the tag query too.
        posts: ({ filter }) => {
            filters.push(filter);
            return { items: filter?.postTypes?.includes('COMMENT') === false ? [parent] : [reply, parent] };
        },
        references: () => [reply],
    });
    await openPerpsTakes(page);

    await expect(cell(page, 'Parent take.').first()).toBeVisible({ timeout: 30_000 });
    expect(filters[0]?.postTypes).toEqual(['ROOT', 'QUOTE']);
    await expect(page.getByText('Parent take.', { exact: true })).toHaveCount(1);
    await expect(page.getByText('Tagged reply under the parent.', { exact: true })).toHaveCount(0);
});
