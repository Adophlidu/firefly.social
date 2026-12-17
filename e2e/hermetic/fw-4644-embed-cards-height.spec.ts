import type { Page, Route } from '@playwright/test';

import { expect, test } from './fixtures';

/**
 * FW-4644: EmbedCards must not shift height through intermediate loading states.
 * - Single token card: stays unmounted until detectAddress + token/search resolve, and keeps the
 *   same height (122px) before and after single_token delivers market_cap_usd.
 * - Multi-embed post: waits for out-of-order sibling queries (excluding retired NFTs) before
 *   mounting the wrapper or indicator bar, so no orphan indicator row or premature card swap occurs.
 * - Wallet card: stays at 76px when an async GoPlus security response mounts SecurityBadge beside a
 *   long ENS name.
 */

const IMAGE =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const ERC20 = '0x2222222222222222222222222222222222222222';
const EOA = '0x1111111111111111111111111111111111111111';
const NFT = '0x3333333333333333333333333333333333333333';
const POST_ID = '990000000000004644';
const AUTHOR_ADDR = `0x${'e2'.repeat(20)}`;
const FIREFLY_APP = '0x2F205D5bbDB60c170adF81Fb6C0F2F79331f3fAE';

interface Gate {
    wait: () => Promise<void>;
    release: () => void;
    reached: Promise<void>;
    markReached: () => void;
}

function createGate(): Gate {
    let release!: () => void;
    let markReached!: () => void;
    const gate = new Promise<void>((resolve) => {
        release = resolve;
    });
    const reached = new Promise<void>((resolve) => {
        markReached = resolve;
    });
    return {
        wait: () => gate,
        release,
        reached,
        markReached,
    };
}

const SCREENSHOT_DIR = '.ff-task/FW-4644/verification';

function createLensPost(content: string) {
    return {
        __typename: 'Post',
        id: POST_ID,
        author: {
            address: AUTHOR_ADDR,
            owner: AUTHOR_ADDR,
            username: {
                localName: 'hermetic-author',
                namespace: '0x1aA55B9042f08f45825dC4b651B64c9F98Af4615',
                value: 'lens/hermetic-author',
            },
            metadata: { name: 'Hermetic author', bio: null, picture: IMAGE, attributes: [] },
            operations: null,
            hasSubscribed: false,
        },
        slug: POST_ID,
        isEdited: false,
        isDeleted: false,
        timestamp: new Date(Date.now() - 60_000).toISOString(),
        contentUri: '',
        feed: { address: '0xcB5E109FFC0E15565082d78E68dDDf2573703580', group: null },
        app: { address: FIREFLY_APP, metadata: { name: 'Firefly' } },
        metadata: {
            __typename: 'TextOnlyMetadata',
            content,
            locale: 'en-US',
            tags: [],
            attributes: [],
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

function corsHeaders(route: Route) {
    return { 'access-control-allow-origin': route.request().headers().origin ?? '*' };
}

async function stubCommonRoutes(page: Page, content: string) {
    const notStubbed = (route: Route) =>
        route.fulfill({
            status: 404,
            headers: corsHeaders(route),
            json: { code: 404, error: ['not stubbed in the hermetic suite'] },
        });
    await page.route('https://api.firefly.land/**', notStubbed);
    await page.route('https://api-dev.firefly.land/**', notStubbed);
    await page.route('https://api.lens.xyz/graphql', (route) => {
        const body = route.request().postDataJSON() as { operationName?: string } | null;
        if (body?.operationName === 'FireflyLensPosts') {
            return route.fulfill({
                headers: corsHeaders(route),
                json: { data: { posts: { items: [createLensPost(content)], pageInfo: { next: null, prev: null } } } },
            });
        }
        return route.fulfill({
            status: 404,
            headers: corsHeaders(route),
            json: { errors: [{ message: 'not stubbed in the hermetic suite' }] },
        });
    });
    await page.route('**/v2/token/token_market_chart**', (route) =>
        route.fulfill({
            headers: corsHeaders(route),
            json: {
                code: 0,
                data: {
                    prices: [
                        [Date.now() - 3600_000, 1.1],
                        [Date.now(), 1.25],
                    ],
                },
            },
        }),
    );
    await page.route('**/api/v6/dex/aggregator/supported/chain**', (route) =>
        route.fulfill({ headers: corsHeaders(route), json: { code: '0', data: [] } }),
    );
    await page.route('https://coingecko-agent.r2d2.to/**', (route) =>
        route.fulfill({ status: 404, headers: corsHeaders(route), json: { error: 'hermetic' } }),
    );
    await page.route('https://gopluslabs.r2d2.to/api/v1/token_security/**', (route) =>
        route.fulfill({ headers: corsHeaders(route), json: { code: 1, result: {} } }),
    );
    await page.route('**/v2/accountConnection**', (route) =>
        route.fulfill({ headers: corsHeaders(route), json: { code: 200, data: { connections: [] } } }),
    );
    await page.route('**/v2/lens_account/account**', (route) =>
        route.fulfill({ headers: corsHeaders(route), json: [] }),
    );
    await page.route('**/v1/user/muteRelation**', (route) =>
        route.fulfill({ headers: corsHeaders(route), json: { code: 0, data: [] } }),
    );
    await page.route('**/v1/year-review/2026/hat/check**', (route) =>
        route.fulfill({ headers: corsHeaders(route), json: { code: 0, data: [] } }),
    );
    await page.route('**/v1/misc/fcog-badges**', (route) =>
        route.fulfill({ headers: corsHeaders(route), json: { code: 0, data: [] } }),
    );
    await page.route('**/v1/polymarket/slugs/list**', (route) =>
        route.fulfill({ headers: corsHeaders(route), json: { code: 0, data: [] } }),
    );
    await page.route('**/v1/privy-api/user**', (route) =>
        route.fulfill({ headers: corsHeaders(route), json: { code: 0, data: null } }),
    );
    await page.route('**/v1/user/create/privy/user**', (route) =>
        route.fulfill({ headers: corsHeaders(route), json: { code: 0, data: null } }),
    );
    await page.route('**/v3/auth/exchangeLegacyJWT**', (route) =>
        route.fulfill({ headers: corsHeaders(route), json: { code: 0, data: null } }),
    );
    await page.route('**/v2/wallet/status**', (route) =>
        route.fulfill({ headers: corsHeaders(route), json: { code: 0, data: [] } }),
    );
    await page.route('**/v2/wallet/profileinfo/list**', (route) =>
        route.fulfill({ headers: corsHeaders(route), json: { code: 0, data: {} } }),
    );
}

test.beforeEach(async ({ context, baseURL }) => {
    if (baseURL) {
        const cookies = [{ name: 'firefly_session_hint', value: '1', url: baseURL, sameSite: 'Lax' as const }];
        if (process.env.FIREFLY_DEV_KEY) {
            cookies.push({
                name: 'firefly_dev_key',
                value: process.env.FIREFLY_DEV_KEY,
                url: baseURL,
                sameSite: 'Lax',
            });
        }
        await context.addCookies(cookies);
    }
});

async function openLensSearch(page: Page, query: string) {
    // Navigate to Lens via client-side tab click so the GraphQL search runs in the browser where
    // page.route applies instead of hydrating a server-side search result.
    await page.goto(`/search/x/posts?q=${encodeURIComponent(query)}`);
    const lensTab = page.getByRole('link', { name: 'Lens', exact: true }).filter({ visible: true }).first();
    await expect(lensTab).toBeVisible();
    await lensTab.click();
    await expect.poll(() => new URL(page.url()).pathname).toBe('/search/lens/posts');
}

test('token embed card stays unmounted while loading and keeps constant height when marketCap arrives', async ({
    page,
}) => {
    const tokenSearchGate = createGate();
    const singleCoinGate = createGate();
    const detectGate = createGate();

    await stubCommonRoutes(page, `Inspect token ${ERC20}`);
    await page.route('**/v2/wallet/detect**', async (route) => {
        detectGate.markReached();
        await detectGate.wait();
        await route.fulfill({
            headers: corsHeaders(route),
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
                                id: `eth_${ERC20}`,
                                type: 'token',
                                attributes: {
                                    address: ERC20,
                                    name: 'Hermetic',
                                    symbol: 'HRMT',
                                    decimals: 18,
                                    coingecko_coin_id: 'hermetic-token',
                                },
                            },
                        },
                    ],
                },
            },
        });
    });
    await page.route('https://firefly.r2d2.to/token/search**', async (route) => {
        tokenSearchGate.markReached();
        await tokenSearchGate.wait();
        await route.fulfill({
            headers: corsHeaders(route),
            json: {
                success: true,
                data: {
                    id: 'hermetic-token',
                    chainId: 1,
                    address: ERC20,
                    symbol: 'HRMT',
                    name: 'Hermetic',
                    price: 1.25,
                    type: 'FungibleToken',
                    logoURL: IMAGE,
                },
            },
        });
    });
    await page.route('**/v2/token/single_token**', async (route) => {
        singleCoinGate.markReached();
        await singleCoinGate.wait();
        await route.fulfill({
            headers: corsHeaders(route),
            json: {
                code: 0,
                data: {
                    id: 'hermetic-token',
                    symbol: 'hrmt',
                    name: 'Hermetic',
                    market_cap_rank: 42,
                    market_data: {
                        token_price_usd: 1.25,
                        market_cap_usd: 12_300_000,
                        price_change_percentage_24h: 3.45,
                    },
                },
            },
        });
    });

    await page.addInitScript(() => {
        const heights: number[] = [];
        (window as unknown as { __embedHeights: number[] }).__embedHeights = heights;
        const start = () => {
            if (!document.documentElement) return;
            const record = () => {
                const el = document.querySelector<HTMLElement>('[data-testid="embed-cards"]');
                if (!el) return;
                const h = Math.round(el.getBoundingClientRect().height);
                if (heights[heights.length - 1] !== h) heights.push(h);
            };
            const resizeObserver = new ResizeObserver(record);
            const observer = new MutationObserver(() => {
                record();
                const el = document.querySelector<HTMLElement>('[data-testid="embed-cards"]');
                if (el) resizeObserver.observe(el);
            });
            observer.observe(document.documentElement, { childList: true, subtree: true });
        };
        if (document.documentElement) start();
        else document.addEventListener('DOMContentLoaded', start, { once: true });
    });

    await openLensSearch(page, 'fw4644-token');
    await detectGate.reached;

    const article = page.locator('article[data-href]').filter({ hasText: 'Inspect token' }).first();
    const postBody = article.locator('article').first();
    await expect(postBody).toBeVisible();
    await expect(page.getByTestId('embed-cards')).toHaveCount(0);
    expect(await postBody.locator('> *').count()).toBe(1);

    // Release detectAddress while token/search stays pending: EmbedCards must not mount an empty wrapper.
    detectGate.release();
    await tokenSearchGate.reached;
    await page.waitForTimeout(150);
    await expect(page.getByTestId('embed-cards')).toHaveCount(0);
    expect(await postBody.locator('> *').count()).toBe(1);

    // Release token/search while single_token stays pending: card renders without Market Cap.
    tokenSearchGate.release();
    await singleCoinGate.reached;
    const embedCards = page.getByTestId('embed-cards');
    await expect(embedCards).toBeVisible();
    await expect(embedCards).toContainText('HRMT');
    await expect(embedCards).not.toContainText('Market Cap');
    const heightBeforeMarketCap = Math.round((await embedCards.boundingBox())!.height);
    const bodyBeforeMarketCap = Math.round((await postBody.boundingBox())!.height);
    await embedCards.screenshot({ path: `${SCREENSHOT_DIR}/01-token-before-market-cap.png` });

    // Release single_token: Market Cap appears, height must stay identical.
    singleCoinGate.release();
    await expect(embedCards).toContainText('Market Cap');
    await expect(embedCards).toContainText('$12.3M');
    await page.waitForTimeout(150);
    const heightAfterMarketCap = Math.round((await embedCards.boundingBox())!.height);
    const bodyAfterMarketCap = Math.round((await postBody.boundingBox())!.height);
    await embedCards.screenshot({ path: `${SCREENSHOT_DIR}/02-token-after-market-cap.png` });

    expect(heightBeforeMarketCap).toBe(122);
    expect(heightAfterMarketCap).toBe(heightBeforeMarketCap);
    expect(bodyAfterMarketCap).toBe(bodyBeforeMarketCap);

    const observed = await page.evaluate(() => (window as unknown as { __embedHeights: number[] }).__embedHeights);
    expect(observed).toEqual([122]);
});

test('multi-embed post waits for out-of-order queries and omits retired NFTs without flashing indicators', async ({
    page,
}) => {
    const detectEoaGate = createGate();
    const profileGate = createGate();

    await stubCommonRoutes(page, `Compare ${EOA} ${ERC20} ${NFT}`);
    await page.route('**/v2/wallet/detect**', async (route) => {
        const address = new URL(route.request().url()).searchParams.get('address')?.toLowerCase();
        if (address === EOA) {
            detectEoaGate.markReached();
            await detectEoaGate.wait();
            await route.fulfill({
                headers: corsHeaders(route),
                json: {
                    code: 0,
                    data: { list: [{ type: 'eth', chain: 'eth', chain_id: '1', address_type: 'eoa' }] },
                },
            });
            return;
        }
        if (address === ERC20) {
            await route.fulfill({
                headers: corsHeaders(route),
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
                            },
                        ],
                    },
                },
            });
            return;
        }
        await route.fulfill({
            headers: corsHeaders(route),
            json: {
                code: 0,
                data: {
                    list: [
                        {
                            type: 'eth',
                            chain: 'eth',
                            chain_id: '1',
                            address_type: 'contract',
                            contract_type: 'ERC721',
                        },
                    ],
                },
            },
        });
    });
    await page.route('https://firefly.r2d2.to/token/search**', (route) =>
        route.fulfill({
            headers: corsHeaders(route),
            json: {
                success: true,
                data: { id: 'hrmt', chainId: 1, address: ERC20, symbol: 'HRMT', name: 'Hermetic', logoURL: IMAGE },
            },
        }),
    );
    await page.route('**/v2/token/single_token**', (route) =>
        route.fulfill({ headers: corsHeaders(route), json: { code: 0, data: null } }),
    );
    await page.route('**/v2/wallet/profileinfo**', async (route) => {
        const addr = new URL(route.request().url()).searchParams.get('walletAddress')?.toLowerCase();
        if (addr !== EOA) {
            await route.fulfill({
                headers: corsHeaders(route),
                json: {
                    code: 0,
                    data: {
                        walletProfiles: [],
                        lensProfilesV3: [],
                        farcasterProfiles: [],
                        twitterProfiles: [],
                        solanaWalletProfiles: [],
                        bskyProfiles: [],
                    },
                },
            });
            return;
        }
        profileGate.markReached();
        await profileGate.wait();
        await route.fulfill({
            headers: corsHeaders(route),
            json: {
                code: 0,
                data: {
                    walletProfiles: [
                        {
                            address: EOA,
                            ens: ['alice.eth'],
                            primary_ens: 'alice.eth',
                            blockchain: 'ethereum',
                            is_connected: false,
                            verifiedSources: [],
                            avatar: IMAGE,
                        },
                    ],
                    solanaWalletProfiles: [],
                    lensProfilesV3: [],
                    farcasterProfiles: [],
                    twitterProfiles: [],
                    bskyProfiles: [],
                },
            },
        });
    });
    await page.route('https://gopluslabs.r2d2.to/api/v1/address_security/**', (route) =>
        route.fulfill({ headers: corsHeaders(route), json: { code: 1, result: {} } }),
    );

    await openLensSearch(page, 'fw4644-multi');
    await detectEoaGate.reached;

    const article = page.locator('article[data-href]').filter({ hasText: 'Compare' }).first();
    const postBody = article.locator('article').first();
    await expect(postBody).toBeVisible();
    await page.waitForTimeout(200);
    // ERC20 + NFT already resolved, EOA detect pending: nothing mounted yet.
    await expect(page.getByTestId('embed-cards')).toHaveCount(0);
    expect(await postBody.locator('> *').count()).toBe(1);

    // EOA detect resolved, profile still pending: still no orphan indicator bar.
    detectEoaGate.release();
    await profileGate.reached;
    await page.waitForTimeout(150);
    await expect(page.getByTestId('embed-cards')).toHaveCount(0);
    expect(await postBody.locator('> *').count()).toBe(1);

    // Release EOA profile: mounts once with alice.eth active and 2 indicators (NFT excluded).
    profileGate.release();
    const embedCards = page.getByTestId('embed-cards');
    await expect(embedCards).toBeVisible();
    await expect(embedCards).toContainText('alice.eth');
    await embedCards.screenshot({ path: `${SCREENSHOT_DIR}/03-multi-embed-wallet-active.png` });

    const indicators = embedCards.locator('.w-\\[60px\\]');
    await expect(indicators).toHaveCount(2);
    // 76px WalletCard + 6px gap + 36px indicator row = 118px.
    expect(Math.round((await embedCards.boundingBox())!.height)).toBe(118);

    await indicators.nth(1).click();
    await expect(embedCards).toContainText('HRMT');
});

test('wallet card truncates a long ENS name and stays 76px when security badge loads', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const securityGate = createGate();
    const longEns = 'very-long-wallet-name-that-must-not-wrap-on-badge.eth';

    await stubCommonRoutes(page, `Wallet ${EOA}`);
    await page.route('**/v2/wallet/detect**', (route) =>
        route.fulfill({
            headers: corsHeaders(route),
            json: { code: 0, data: { list: [{ type: 'eth', chain: 'eth', chain_id: '1', address_type: 'eoa' }] } },
        }),
    );
    await page.route('**/v2/wallet/profileinfo**', (route) =>
        route.fulfill({
            headers: corsHeaders(route),
            json: {
                code: 0,
                data: {
                    walletProfiles: [
                        {
                            address: EOA,
                            ens: [longEns],
                            primary_ens: longEns,
                            blockchain: 'ethereum',
                            is_connected: false,
                            verifiedSources: [],
                            avatar: IMAGE,
                        },
                    ],
                    solanaWalletProfiles: [],
                    lensProfilesV3: [],
                    farcasterProfiles: [],
                    twitterProfiles: [],
                    bskyProfiles: [],
                },
            },
        }),
    );
    await page.route('https://gopluslabs.r2d2.to/api/v1/address_security/**', async (route) => {
        securityGate.markReached();
        await securityGate.wait();
        await route.fulfill({
            headers: corsHeaders(route),
            json: {
                code: 1,
                result: {
                    phishing_activities: '1',
                },
            },
        });
    });

    await openLensSearch(page, 'fw4644-wallet');
    await securityGate.reached;

    const embedCards = page.getByTestId('embed-cards');
    await expect(embedCards).toBeVisible();
    await expect(embedCards).toContainText(longEns);
    const heightBefore = Math.round((await embedCards.boundingBox())!.height);
    expect(heightBefore).toBe(76);
    await embedCards.screenshot({ path: `${SCREENSHOT_DIR}/04-wallet-before-security.png` });

    securityGate.release();
    await expect(embedCards.locator('svg[color="#ff3545"], svg.text-warn').first()).toBeVisible();
    await page.waitForTimeout(100);
    const heightAfter = Math.round((await embedCards.boundingBox())!.height);
    expect(heightAfter).toBe(76);
    await embedCards.screenshot({ path: `${SCREENSHOT_DIR}/05-wallet-after-security.png` });
});
