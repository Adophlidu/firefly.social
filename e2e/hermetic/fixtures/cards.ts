import { Buffer } from 'node:buffer';

import { type APIRequestContext, expect, type Locator, type Page, type Route, test } from '@playwright/test';

/**
 * Shared stubs for the FW-8221 Renaiss Cards hermetic specs.
 *
 * Every `/v1/renaiss/*` call is answered from here (bodies trimmed from the api-dev testnet samples
 * recorded for FW-8221), media is replaced by a 1×1 PNG and every other Firefly call that carries
 * the fake seeded token is answered with a 503 so it can never 401 and sign the seeded session out.
 *
 * The Cards section needs `NEXT_PUBLIC_CARDS_FEATURES=enabled` (and `NEXT_PUBLIC_RENAISS_NETWORK=testnet`)
 * on the dev server; `skipUnlessCardsEnabled` skips the specs when `/cards` answers 404.
 */

export const SAFE_ADDRESS = '0x5afe00000000000000000000000000000000c0de';
export const FIREFLY_WALLET_ADDRESS = '0x1234567890abcdef1234567890abcdef12345678';
export const BLOB_HOST = 'https://8nothtoc5ds7a0x3.public.blob.vercel-storage.com';
export const DISCLAIMER_STORAGE_KEY = 'firefly.cards.disclaimer.acknowledged';

const PNG_1X1 = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
);

const USDT = (dollars: number) => `${dollars}000000000000000000`;

function pack(
    slug: string,
    name: string,
    dollars: number,
    evCents: string,
    extra: Record<string, unknown> = {},
): Record<string, unknown> {
    return {
        id: `pack-${slug}`,
        slug,
        name,
        packType: 'v3',
        stage: 'active',
        description: `${name} description.`,
        author: 'Renaiss',
        priceInUsdt: USDT(dollars),
        expectedValueInUsd: evCents,
        featuredCardFmvInUsd: null,
        packBannerVideoUrl: `${BLOB_HOST}/packs/${slug}/bg.webp`,
        gachaMachineVideoUrl: `${BLOB_HOST}/packs/${slug}/gacha.webp`,
        gachaRippingPackAnimationVideoUrl: null,
        onChainPackId: `0x${slug.replace(/[^a-f0-9]/g, '').padEnd(64, '0')}`,
        vendingMachineAddress: '0xeeddf88d5cb406cc27f6eea4636566b4943e3737',
        ...extra,
    };
}

/** `gacha/packs?stage=active`, deliberately NOT in price order (the app sorts by price ascending). */
export const ACTIVE_PACKS = [
    pack('adventure-pack', 'Adventure Pack', 66, '6385', {
        packType: 'v3-limited',
        featuredCardFmvInUsd: '190000',
        packBannerVideoUrl: `${BLOB_HOST}/packs/adventure/bg.mp4`,
    }),
    pack('pandora-28', 'PANDORA 28', 28, '3100', {
        id: 'c449075a-4efe-453f-b2e0-6a14457f8520',
        onChainPackId: '0x61a4c92ba92fa711ec3d78b9c12a0c52619053076d9d3552448efd76d6d141c4',
    }),
    pack('pandora-48', 'PANDORA 48', 48, '5300'),
    pack('pandora-88', 'PANDORA 88', 88, '8800'),
    pack('pandora-248', 'PANDORA 248', 250, '25000'),
];

/** Tiers of PANDORA 28 on testnet, rarest last in the payload (the app puts the rarest first). */
export const PANDORA_TIERS = [
    {
        tier: 0,
        name: 'C',
        chance: 81,
        minBuybackBaseValueInUsd: '2000',
        maxBuybackBaseValueInUsd: '2500',
        cardCount: 165,
    },
    {
        tier: 1,
        name: 'B',
        chance: 15,
        minBuybackBaseValueInUsd: '4600',
        maxBuybackBaseValueInUsd: '5800',
        cardCount: 29,
    },
    {
        tier: 3,
        name: 'S',
        chance: 'UNDER-1-PERCENT',
        minBuybackBaseValueInUsd: '14700',
        maxBuybackBaseValueInUsd: '47460',
        cardCount: 27,
    },
    {
        tier: 2,
        name: 'A',
        chance: 3,
        minBuybackBaseValueInUsd: '6400',
        maxBuybackBaseValueInUsd: '14070',
        cardCount: 56,
    },
];

export const LONG_DESCRIPTION = Array.from(
    { length: 16 },
    (_, index) => `Line ${index + 1}: every pull is backed by transparent, verifiable mechanics.`,
).join('\n');

export function packDetail(slug: string, overrides: Record<string, unknown> = {}) {
    const base = ACTIVE_PACKS.find((item) => item.slug === slug) ?? pack(slug, slug.toUpperCase(), 10, '1000');
    return {
        cardPack: {
            ...base,
            tiers: PANDORA_TIERS,
            buybackConfig: [
                { buybackPercentage: 90, buybackExpiredInSeconds: 3600 },
                { buybackPercentage: 85, buybackExpiredInSeconds: 86400 },
                { buybackPercentage: 50, buybackExpiredInSeconds: 259200 },
            ],
            buybackWindowSeconds: 600,
            ...overrides,
        },
        buybackWindowSeconds: 600,
    };
}

/** One card per tier; tier S lists the same token twice so the grid shows an `x2` badge. */
export function packContents(tier: string | null) {
    const card = (tokenId: string, name: string, bbbv: string) => ({
        tokenId,
        name,
        tier,
        buybackBaseValueInUsd: bbbv,
        frontImageUrl: `${BLOB_HOST}/contents/${tokenId}.jpg`,
        psaCert: null,
        packId: 'c449075a-4efe-453f-b2e0-6a14457f8520',
        packSlug: 'pandora-28',
        packName: 'PANDORA 28',
        onChainPackId: null,
    });
    const cards =
        tier === 'S'
            ? [card('900', 'Tier S Charizard', '47460'), card('900', 'Tier S Charizard', '47460')]
            : [card(`9${tier ?? 'x'}`, `Tier ${tier ?? 'all'} Sample Card`, '2000')];
    return { cards, items: cards, pagination: { total: cards.length, limit: 20, offset: 0, hasMore: false } };
}

export const PULL_HISTORY = {
    buybackWindowSeconds: 600,
    pulls: [
        {
            tokenId: '9441',
            name: 'Art Rare #143 Krookodile',
            tier: 'C',
            buybackBaseValueInUsd: '4949',
            frontImageUrl: `${BLOB_HOST}/pulls/1.jpg`,
        },
        {
            tokenId: '9243',
            name: 'Art Rare #090 Skwovet',
            tier: 'C',
            buybackBaseValueInUsd: '4700',
            frontImageUrl: `${BLOB_HOST}/pulls/2.jpg`,
        },
        {
            tokenId: '7824',
            name: 'Shiny Star V #212 Flapple',
            tier: 'B',
            buybackBaseValueInUsd: '6208',
            frontImageUrl: `${BLOB_HOST}/pulls/3.jpg`,
        },
    ],
    pagination: { limit: 20, offset: 0, hasMore: false },
};

/** `cards/:tokenId` of the testnet sample card-0 (a PSA 10 Wimpod). */
export const CARD_0_TOKEN_ID = '101453247080190381732719269774217083603211475897527260943598128768614850909579';
export const CARD_0 = {
    collectible: {
        tokenId: CARD_0_TOKEN_ID,
        type: 'POKEMON',
        name: 'PSA 10 Gem Mint 2023 Pokemon Japanese Sv4k-Ancient Roar #069 Wimpod',
        setName: 'Pokemon Japanese Sv4k-Ancient Roar',
        cardNumber: '069',
        pokemonName: 'Wimpod',
        ownerAddress: '0xe60cb5dbfa120e777a36742b1e9a1fa2e8d54c7e',
        askPriceInUSDT: 'NO-ASK-PRICE',
        askExpiresAt: null,
        fmvPriceInUSD: '3072',
        fmvUpdatedAt: '2026-09-07T08:46:29.416Z',
        frontImageUrl: `${BLOB_HOST}/graded-cards-renders/PSA142534995/nft_image_silver.jpg`,
        backImageUrl: `${BLOB_HOST}/graded-cards-renders/PSA142534995/nft_image_back_silver.jpg`,
        frontWithoutStandImageUrl: `${BLOB_HOST}/graded-cards-renders/PSA142534995/nft_image_standalone_silver.png`,
        attributes: [
            { trait: 'Serial', value: 'PSA142534995' },
            { trait: 'Language', value: 'Japanese' },
        ],
        reservation: null,
        vaultLocation: 'platform',
        vaultProviderInfo: { id: 'hkYamacardoVault', businessName: 'Yamacardo', countryCode: 'HK', venue: 'permanent' },
        vaultRegionCountryCode: 'HK',
        gradingCompany: 'PSA',
        grade: '10 Gem Mint',
        year: 2023,
        owner: { id: null, username: null, avatarUrl: null },
        ownerBy: { id: null, username: null, avatarUrl: null, address: '0xE60cB5dBfa120e777A36742b1e9A1FA2E8D54C7E' },
    },
    pricing: { price: null, top_offer: null, last_sale: null, price_history: [], offers: [] },
    activities: { activities: [], nextCursor: null },
};

export function renaissAccount(ready = true) {
    return {
        network: 'testnet',
        chainId: 97,
        ready,
        onboarded: ready,
        ownerWalletAddress: ready ? SAFE_ADDRESS : null,
        depositAddress: ready ? SAFE_ADDRESS : null,
        fireflyWalletAddress: FIREFLY_WALLET_ADDRESS,
        permit2Approved: ready,
    };
}

export function walletFunding(cashDollars: number) {
    return {
        walletAddress: SAFE_ADDRESS,
        depositAddress: SAFE_ADDRESS,
        chainId: 97,
        chainName: 'BSC Testnet',
        explorerUrl: 'https://testnet.bscscan.com',
        token: { symbol: 'USDT', address: '0x0000000000000000000000000000000000000001', decimals: 18 },
        balances: { safeUsdt: USDT(cashDollars) },
        deposit: {},
        withdraw: {},
    };
}

/** An offer for the draw the session stub resolves (`checkoutId: chk-1`): $23.8 instant price on a $28 BBBV → 85%. */
export const ZACIAN_OFFER = {
    packId: 'c449075a-4efe-453f-b2e0-6a14457f8520',
    vendingMachineAddress: '0xeeddf88d5cb406cc27f6eea4636566b4943e3737',
    buybackAuthorization: {
        buybackIds: ['1'],
        token: '0x0000000000000000000000000000000000000001',
        amount: '23800000000000000000',
    },
    buybackAmountInUsdt: '23800000000000000000',
    buybackBaseValueInUsd: '2800',
    expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
    tokenId: '1',
    checkoutId: 'chk-1',
    settlementId: null,
    cardName: 'Art Rare #87 Zacian',
    setName: 'Pokemon Japanese Expedition',
    cardNumber: '087',
    tier: 'C',
    frontImageUrl: 'https://example.test/front.jpg',
    backImageUrl: null,
};

export const OWNED_CARDS = [
    {
        tokenId: '201',
        name: 'Budget Pikachu',
        setName: 'Base Set',
        frontImageUrl: `${BLOB_HOST}/owned/201.jpg`,
        buybackBaseValueInUsd: '1500',
        tier: 'C',
    },
    {
        tokenId: '202',
        name: 'Premium Mewtwo',
        setName: 'Base Set',
        frontImageUrl: `${BLOB_HOST}/owned/202.jpg`,
        buybackBaseValueInUsd: '9900',
        tier: 'A',
    },
];

const PREPARED_PACK_ID = 'c449075a-4efe-453f-b2e0-6a14457f8520';

export const PULL_DRAW = {
    tokenId: '1',
    cardName: 'Art Rare #87 Zacian',
    setName: 'Pokemon Japanese Expedition',
    tier: 'C',
    frontImageUrl: 'https://example.test/front.jpg',
    checkoutId: 'chk-1',
};

export const PULL_SESSION_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';

/** `POST gacha/pull/stream`: the pull is accepted and polled through its session. */
export const PULL_STARTED = { sessionId: PULL_SESSION_ID, status: 'pending' };

/** One upstream event as `GET gacha/pull/sessions/:id` relays it. */
export interface PullSessionEvent {
    event: string;
    data: unknown;
}

/** The v3 events of a resolved pull: the pack opens, then `GACHA_V3_DRAW_RESOLVED` with the draw. */
export const SESSION_V3_RESOLVED_EVENTS: PullSessionEvent[] = [
    { event: 'GACHA_V3_OPEN_PACK', data: { status: 'pending' } },
    {
        event: 'GACHA_V3_DRAW_RESOLVED',
        data: { status: 'complete', draws: [PULL_DRAW], txHashes: ['0xabc'], checkoutId: 'chk-1' },
    },
];

/** The Renaiss v2 events (`POST /v2/gacha/pull/stream` behind the BFF): stage events, then `draws_resolved`. */
const V2_EVENT_BASE = {
    buyerWalletAddress: SAFE_ADDRESS,
    packId: PREPARED_PACK_ID,
    nonce: '1',
    numOfTokens: 1,
    message: '',
};
export const PULL_PERMIT_FUND_TX_HASH = '0xabc';
export const SESSION_V2_STAGE_EVENTS: PullSessionEvent[] = [
    ...['pull_started', 'payment_queued', 'payment_submitting'].map((event) => ({ event, data: V2_EVENT_BASE })),
    { event: 'payment_confirmed', data: { ...V2_EVENT_BASE, permitFundTxHash: PULL_PERMIT_FUND_TX_HASH } },
];
export const SESSION_V2_RESOLVED_EVENTS: PullSessionEvent[] = [
    ...SESSION_V2_STAGE_EVENTS,
    {
        event: 'draws_resolved',
        data: {
            ...V2_EVENT_BASE,
            status: 'RESOLVED',
            packName: 'PANDORA 28',
            pulledAt: '2026-10-13T05:46:27.000Z',
            permitFundTxHash: PULL_PERMIT_FUND_TX_HASH,
            draws: [
                {
                    settlementId: 'settle-1',
                    tokenId: PULL_DRAW.tokenId,
                    releaseTxHash: null,
                    buybackTxHash: null,
                    collectible: {
                        name: PULL_DRAW.cardName,
                        frontImageUrl: PULL_DRAW.frontImageUrl,
                        imageUrl: PULL_DRAW.frontImageUrl,
                        tier: PULL_DRAW.tier,
                        buybackBaseValueInUSD: '2800',
                        snapshotBuybackValueInUsdt: '23800000000000000000',
                    },
                },
            ],
        },
    },
];

/** A `GET gacha/pull/sessions/:id` answer. */
export function pullSession(
    status: 'pending' | 'opening' | 'resolved' | 'failed',
    events: PullSessionEvent[] = [],
    error: string | null = null,
) {
    return { sessionId: PULL_SESSION_ID, status, events, error };
}

/** A `sessions/:id` handler answering `sessions` in order, then the last one for every later poll. */
export function scriptedPullSession(...sessions: Array<ReturnType<typeof pullSession>>): RenaissHandler {
    let index = 0;
    return () => ok(sessions[Math.min(index++, sessions.length - 1)]);
}

/** The default script: pending → opening (the rip video runs) → resolved with the draw. */
export function resolvedPullSession(events: PullSessionEvent[] = SESSION_V3_RESOLVED_EVENTS): RenaissHandler {
    return scriptedPullSession(
        pullSession('pending'),
        pullSession('opening', events.slice(0, 1)),
        pullSession('resolved', events),
    );
}

/** A v2 `users/:address/pull-history` group (one row per multi-pull) for `PULL_DRAW`, enriched by the backend. */
export function pullHistoryGroup(pulledAt = new Date().toISOString()) {
    return {
        permitFundTxHash: PULL_PERMIT_FUND_TX_HASH,
        packId: PREPARED_PACK_ID,
        packName: 'PANDORA 28',
        pulledAt,
        numOfTokens: 1,
        buyerWalletAddress: SAFE_ADDRESS,
        status: 'RESOLVED',
        draws: [
            {
                settlementId: 'settle-1',
                tokenId: PULL_DRAW.tokenId,
                releaseTxHash: null,
                buybackTxHash: null,
                name: PULL_DRAW.cardName,
                tier: PULL_DRAW.tier,
                frontImageUrl: PULL_DRAW.frontImageUrl,
                packSlug: 'pandora-28',
            },
        ],
    };
}

export const userPullHistory = (pulls: unknown[] = []) => ok({ pulls, limit: 20, offset: 0, hasMore: false });

export const PREPARED_PULL = {
    permit2TypedData: { domain: { name: 'Permit2' }, message: { nonce: '1' } },
    unsignedPullPayload: {
        packId: PREPARED_PACK_ID,
        builderCode: 'firefly',
        numOfTokens: 1,
        amountPerToken: USDT(28),
        nonce: '1',
        deadline: '9999999999',
    },
};

// ---------------------------------------------------------------------------------------------
// Route stubbing

export type StubReply =
    | { json: unknown; status?: number }
    | { body: string; contentType: string; status?: number }
    | 'abort';

export const ok = (data: unknown): StubReply => ({ json: { code: 0, data } });
export const fail = (code: number, status = 400, data?: unknown): StubReply => ({
    status,
    json: { code, error: ['e2e stubbed failure'], ...(data === undefined ? {} : { data }) },
});

export type RenaissRouteKey =
    | 'packs'
    | 'pack'
    | 'contents'
    | 'pullHistory'
    | 'card'
    | 'account'
    | 'createAccount'
    | 'user'
    | 'userCards'
    | 'activities'
    | 'userPullHistory'
    | 'funding'
    | 'offers'
    | 'buyback'
    | 'prepare'
    | 'stream'
    | 'session';

export interface RenaissCall {
    key: RenaissRouteKey | 'unknown';
    method: string;
    url: URL;
    /** Path segment captured by the route (`slug`, `tokenId`, address). */
    param: string | null;
    body: Record<string, unknown> | null;
}

export type RenaissHandler = (call: RenaissCall) => StubReply | Promise<StubReply>;

function matchRenaissPath(path: string): { key: RenaissRouteKey | 'unknown'; param: string | null } {
    const segments = path.split('/').filter(Boolean).map(decodeURIComponent);
    const [a, b, c, d] = segments;
    if (a === 'gacha' && b === 'packs' && segments.length === 2) return { key: 'packs', param: null };
    if (a === 'gacha' && b === 'packs' && c && segments.length === 3) return { key: 'pack', param: c };
    if (a === 'gacha' && b === 'packs' && c && d === 'contents') return { key: 'contents', param: c };
    if (a === 'gacha' && b === 'packs' && c && d === 'pull-history') return { key: 'pullHistory', param: c };
    if (a === 'gacha' && b === 'buyback' && c === 'offers') return { key: 'offers', param: null };
    if (a === 'gacha' && b === 'buyback' && segments.length === 2) return { key: 'buyback', param: null };
    if (a === 'gacha' && b === 'pull' && c === 'prepare') return { key: 'prepare', param: null };
    if (a === 'gacha' && b === 'pull' && c === 'stream') return { key: 'stream', param: null };
    if (a === 'gacha' && b === 'pull' && c === 'sessions' && d) return { key: 'session', param: d };
    if (a === 'cards' && b) return { key: 'card', param: b };
    if (a === 'account') return { key: 'account', param: null };
    if (a === 'createAccount') return { key: 'createAccount', param: null };
    if (a === 'users' && b && c === 'cards') return { key: 'userCards', param: b };
    if (a === 'users' && b && c === 'activities') return { key: 'activities', param: b };
    if (a === 'users' && b && c === 'pull-history') return { key: 'userPullHistory', param: b };
    if (a === 'users' && b && segments.length === 2) return { key: 'user', param: b };
    if (a === 'wallet' && b === 'funding') return { key: 'funding', param: null };
    return { key: 'unknown', param: null };
}

/** Public data every Cards page reads; signed-in state (account, offers, cards…) is opt-in per test. */
export const DEFAULT_RENAISS_HANDLERS: Partial<Record<RenaissRouteKey, RenaissHandler>> = {
    packs: () =>
        ok({
            cardPacks: ACTIVE_PACKS,
            pagination: { total: ACTIVE_PACKS.length, limit: 20, offset: 0, hasMore: false },
        }),
    pack: ({ param }) => ok(packDetail(param ?? '')),
    contents: ({ url }) => ok(packContents(url.searchParams.get('tier'))),
    pullHistory: ({ param }) => ok({ ...PULL_HISTORY, cardPack: packDetail(param ?? '').cardPack }),
    card: ({ param }) => (param === CARD_0_TOKEN_ID ? ok(CARD_0) : fail(2697, 404, { code: 'COLLECTIBLE_NOT_FOUND' })),
    account: () => fail(2704, 400),
    user: () => fail(1000, 500),
    userCards: () => ok({ collection: [], pagination: { total: 0, limit: 20, offset: 0, hasMore: false } }),
    activities: () => ok({ activities: [], nextCursor: null }),
    userPullHistory: () => userPullHistory(),
    funding: () => ok(walletFunding(100)),
    offers: () => ok({ offers: [], pagination: { hasMore: false, offset: 0, limit: 20 } }),
};

/** Handlers for a signed-in account whose Renaiss account is ready, with `$cash` in the Safe. */
export function readyAccountHandlers(cash = 100): Partial<Record<RenaissRouteKey, RenaissHandler>> {
    return {
        account: () => ok(renaissAccount(true)),
        funding: () => ok(walletFunding(cash)),
    };
}

async function fulfill(route: Route, reply: StubReply) {
    if (reply === 'abort') return route.abort();
    if ('json' in reply) return route.fulfill({ status: reply.status ?? 200, json: reply.json });
    return route.fulfill({ status: reply.status ?? 200, contentType: reply.contentType, body: reply.body });
}

export interface SetupCardsOptions {
    /** Drop the seeded Firefly session so the page boots signed out. */
    signedOut?: boolean;
    /** Pre-acknowledge the Legal Disclaimer (default) so pack pages are not covered by it. */
    acknowledgeDisclaimer?: boolean;
    /**
     * What `/api/geo` answers with. Defaults to a restricted country (`US`) so the Legal
     * Disclaimer shows when it is not pre-acknowledged; pass nulls for an unknown location.
     */
    geo?: { country: string | null; region: string | null };
    handlers?: Partial<Record<RenaissRouteKey, RenaissHandler>>;
}

export interface CardsStubs {
    calls: RenaissCall[];
    /** Replace a handler mid-test (e.g. to recover from a failure). */
    setHandler: (key: RenaissRouteKey, handler: RenaissHandler) => void;
    callsOf: (key: RenaissRouteKey) => RenaissCall[];
}

const SEEDED_TOKEN = 'e2e-fake-token';
/** Session-gated routes the base fixture already stubs on the context. */
const CONTEXT_STUBBED_PATHS = ['/v1/accountConnection', '/v2/lens_account/account'];

export async function setupCards(page: Page, options: SetupCardsOptions = {}): Promise<CardsStubs> {
    const { signedOut = false, acknowledgeDisclaimer = true, geo = { country: 'US', region: null } } = options;
    const handlers = { ...DEFAULT_RENAISS_HANDLERS, ...options.handlers };
    const calls: RenaissCall[] = [];

    if (signedOut) await page.addInitScript(() => window.localStorage.removeItem('firefly-state'));
    if (acknowledgeDisclaimer) {
        await page.addInitScript((key) => window.localStorage.setItem(key, '1'), DISCLAIMER_STORAGE_KEY);
    }

    // Registered first so every route below takes precedence (Playwright runs the newest match first).
    // A Firefly request with the fake token would 401 on the real backend and sign the session out.
    await page.route(/^https:\/\/api(-dev)?\.firefly\.land\//, (route) => {
        const request = route.request();
        const path = new URL(request.url()).pathname;
        const authorization = request.headers().authorization ?? '';
        if (!authorization.includes(SEEDED_TOKEN) || CONTEXT_STUBBED_PATHS.includes(path)) return route.fallback();
        return route.fulfill({ status: 503, json: { code: 503, error: ['e2e: not stubbed'] } });
    });
    await page.route(/^https:\/\/api(-dev)?\.firefly\.land\/v3\/auth\/(exchangeLegacyJWT|refreshJWT)/, (route) =>
        route.fulfill({
            json: {
                data: { access_token_v3: SEEDED_TOKEN, refresh_token_v3: `${SEEDED_TOKEN}-refresh`, session_id: 'e2e' },
            },
        }),
    );
    await page.route(/^https:\/\/api(-dev)?\.firefly\.land\/v2\/wallet\/profileinfo\/list/, (route) =>
        route.fulfill({ json: { code: 0, data: { walletAddress: [] } } }),
    );

    // Media: no real downloads, no video decoding.
    await page.route(/\.(mp4|webm|mov|m4v)(\?|$)/i, (route) => route.abort());
    await page.route(`${BLOB_HOST}/**`, (route) => route.fulfill({ contentType: 'image/png', body: PNG_1X1 }));
    await page.route('https://example.test/**', (route) => route.fulfill({ contentType: 'image/png', body: PNG_1X1 }));
    await page.route('https://www.renaiss.xyz/pack-renders/**', (route) =>
        route.fulfill({ contentType: 'image/png', body: PNG_1X1 }),
    );
    await page.route('**/_next/image?**', (route) => route.fulfill({ contentType: 'image/png', body: PNG_1X1 }));

    await page.route('**/api/geo', (route) => route.fulfill({ json: { data: geo } }));

    await page.route('**/v1/renaiss/**', async (route) => {
        const request = route.request();
        const url = new URL(request.url());
        const path = url.pathname.split('/v1/renaiss/')[1] ?? '';
        const { key, param } = matchRenaissPath(path);
        let body: Record<string, unknown> | null = null;
        try {
            body = request.postDataJSON() as Record<string, unknown> | null;
        } catch {
            body = null;
        }
        const call: RenaissCall = { key, method: request.method(), url, param, body };
        calls.push(call);

        const handler = key === 'unknown' ? undefined : handlers[key];
        if (!handler) return route.fulfill({ status: 404, json: { code: 404, error: [`e2e: no stub for ${path}`] } });
        return fulfill(route, await handler(call));
    });

    return {
        calls,
        setHandler: (key, handler) => {
            handlers[key] = handler;
        },
        callsOf: (key) => calls.filter((call) => call.key === key),
    };
}

/** Every Renaiss request names the network: in the query for GET, in the JSON body for POST. */
export function expectNetworkOnEveryCall(calls: RenaissCall[]) {
    expect(calls.length).toBeGreaterThan(0);
    for (const call of calls) {
        const network = call.method === 'GET' ? call.url.searchParams.get('network') : call.body?.network;
        expect(network, `${call.method} ${call.url.pathname}`).toMatch(/^(mainnet|testnet)$/);
    }
}

let cardsEnabled: boolean | undefined;

/**
 * Skips the calling spec when the dev server runs with the Cards flag off (`/cards` is a 404 from
 * the proxy then). Call it from `test.beforeEach`.
 */
export async function skipUnlessCardsEnabled(request: APIRequestContext) {
    if (cardsEnabled === undefined) {
        // The first probe may wait on a cold `next dev` compile.
        test.setTimeout(180_000);
        const response = await request.get('/cards', { maxRedirects: 0, timeout: 120_000 });
        cardsEnabled = response.status() !== 404;
    }
    test.skip(
        !cardsEnabled,
        'NEXT_PUBLIC_CARDS_FEATURES is not enabled on the dev server (/cards answers 404); start it with NEXT_PUBLIC_CARDS_FEATURES=enabled NEXT_PUBLIC_RENAISS_NETWORK=testnet.',
    );
}

/** The `aria-label`s of the matched elements in DOM order (links here are labelled by name). */
export function ariaLabels(locator: Locator) {
    return locator.evaluateAll((elements) => elements.map((element) => element.getAttribute('aria-label')));
}
