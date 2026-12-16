/**
 * Fixtures the hermetic server mock (`register.mjs`) answers on the dev server, and that the specs
 * assert against. Every id here is made up and does not exist on the real backends, so the mock
 * only ever answers for requests the specs make; anything else passes through untouched.
 *
 * Plain ESM (not TypeScript) because Node loads it through `--import` inside the Next dev server.
 */

const IMAGE =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const FIREFLY_APP = '0x2F205D5bbDB60c170adF81Fb6C0F2F79331f3fAE';
const HOUR = 3600 * 1000;

/** A Firefly account whose `profileinfo` lists a Firefly Lens account. */
export const PROFILE_WITH_LENS_UID = '990000000001';
/** A Firefly account whose `profileinfo` lists no Firefly Lens account. */
export const PROFILE_WITHOUT_LENS_UID = '990000000002';
/** A Firefly account whose `profileinfo` lists both Privy EVM and Solana wallets. */
export const PROFILE_WITH_WALLETS_UID = '990000000003';
export const PROFILE_WITH_WALLETS_EVM = '0xe52900000000000000000000000000000000578c';
export const PROFILE_WITH_WALLETS_SOLANA = '5gyK111111111111111111111111111111111111pNaL';
export const PROFILE_LENS_ACCOUNT = `0x${'e2'.repeat(20)}`;
/**
 * Uids with this prefix all exist in the mock. The server probe asks for a fresh one per run: the
 * profile page caches `profileinfo` (`'use cache'`, 5 min) across dev-server restarts, so a fixed
 * uid could still answer from a server that loaded the mock earlier.
 */
export const PROBE_UID_PREFIX = '991';
export const PROBE_DISPLAY_NAME = 'Hermetic probe';

/** A Take on Lens, served to the post detail page (server render and client refetch). */
export const TAKE_POST_ID = '990000000000000001';
export const TAKE_POST_CONTENT = 'Hermetic Take on the ETH perps market.';

/** A Polymarket market Take on Lens, referencing LONG_EVENT_* so its quoted card renders on SSR and client. */
export const PREDICTION_TAKE_POST_ID = '990000000000000002';
export const PREDICTION_TAKE_POST_CONTENT = 'Hermetic Take on the long-slug prediction event.';

/** A Polymarket event whose slug is longer than an `lpt1/item/` key allows (40 characters). */
export const LONG_EVENT_SLUG = 'will-the-hermetic-e2e-suite-run-in-ci-before-the-end-of-2026';
export const LONG_EVENT_ID = '990001';
export const LONG_EVENT_TITLE = 'Will the hermetic e2e suite run in CI before the end of 2026?';
const LONG_EVENT_CONDITION_ID = `0x${'d'.repeat(64)}`;

/** A coin page (`/token/cex/<id>`) for an ERC-20 on Ethereum, served by the token worker's search. */
export const TOKEN_COIN_ID = 'ff-e2e-hermetic-coin';
export const TOKEN_ADDRESS = `0x${'e2e0'.repeat(10)}`;
export const TOKEN_SYMBOL = 'HRMT';
export const TOKEN_NAME = 'Hermetic Coin';

/** An X post served by the Nitter status endpoint with `media: null` so the client revalidates media. */
export const X_GIF_POST_ID = '990000000000008447';
export const X_VIDEO_POST_ID = '990000000000008448';

/** Hermetic wallet profiles with short and overflowing ENS lists for tooltip collapse tests. */
export const WALLET_SHORT_ENS_ADDRESS = `0x${'8485a'.repeat(8)}`;
export const WALLET_LONG_ENS_ADDRESS = `0x${'8485b'.repeat(8)}`;
const WALLET_LONG_LABELHASH_ENS = `[${'596154d1'.repeat(8)}].eth`;
export const WALLET_SHORT_ENS_NAMES = ['short-one.eth', 'short-two.eth', 'short-three.eth'];
export const WALLET_LONG_ENS_NAMES = [
    ...Array.from({ length: 18 }, (_, index) => `long-domain-${String(index + 1).padStart(2, '0')}.eth`),
    WALLET_LONG_LABELHASH_ENS,
    ...Array.from({ length: 55 }, (_, index) => `extra-domain-${String(index + 19).padStart(2, '0')}.eth`),
];

/** `POST /v2/wallet/status` body for the hermetic wallet fixtures, or null otherwise. */
export function walletStatusResponse(addresses) {
    if (!Array.isArray(addresses) || addresses.length === 0) return null;
    const normalized = addresses.map((address) => address?.toLowerCase());
    if (
        !normalized.every(
            (address) =>
                address === WALLET_SHORT_ENS_ADDRESS ||
                address === WALLET_LONG_ENS_ADDRESS ||
                address === PROFILE_WITH_WALLETS_EVM,
        )
    ) {
        return null;
    }
    return { code: 0, data: normalized.map((address) => ({ address, is_hack: false })) };
}

/** Hermetic X profile handles covering poisoned Nitter 404s, SSR deferral, and genuine missing users. */
export const X_POISONED_NITTER_HANDLE = 'ff8479poisoned';
export const X_NITTER_MISS_HANDLE = 'ff8479nitterms';
export const X_MISSING_HANDLE = 'ff8479missing';

/** `GET nitter.r2d2.to/api/:handle/profile` body, or null for any non-fixture handle. */
export function nitterProfileResponse(handle, isCacheBusted) {
    const normalized = handle?.toLowerCase();
    if (normalized === X_POISONED_NITTER_HANDLE) {
        if (!isCacheBusted) {
            return { code: -1, error: 'User not found', error_type: 'not_found' };
        }
        return {
            code: 0,
            data: {
                user: {
                    id: '990000000000008478',
                    username: X_POISONED_NITTER_HANDLE,
                    fullname: 'Poisoned Nitter Recovered',
                    location: '',
                    website: '',
                    bio: 'recovered.eth',
                    userPic: '',
                    banner: '',
                    pinnedTweet: 0,
                    following: 13,
                    followers: 1,
                    tweets: 25,
                    likes: 5,
                    media: 0,
                    verifiedType: 'None',
                    protected: false,
                    suspended: false,
                    joinDate: 1670151964,
                },
                photoRail: [],
                pinned: null,
            },
        };
    }
    if (normalized === X_NITTER_MISS_HANDLE) {
        return { code: -1, error: 'User not found', error_type: 'not_found' };
    }
    if (normalized === X_MISSING_HANDLE) {
        return {
            code: 0,
            data: {
                user: {
                    id: '',
                    username: X_MISSING_HANDLE,
                    fullname: '',
                    location: '',
                    website: '',
                    bio: '',
                    userPic: '',
                    banner: '',
                    pinnedTweet: 0,
                    following: 0,
                    followers: 0,
                    tweets: 0,
                    likes: 0,
                    media: 0,
                    verifiedType: 'None',
                    protected: false,
                    suspended: false,
                    joinDate: -62169984000,
                },
                photoRail: [],
                pinned: null,
            },
        };
    }
    return null;
}

/** `GET /v1/logreport/getpoststate?post_id=…` body for the hermetic X tweets, or null otherwise. */
export function postStateResponse(postId) {
    if (postId !== X_GIF_POST_ID && postId !== X_VIDEO_POST_ID) return null;
    return { code: 0, data: { post_id: postId, state: false } };
}

/** `GET nitter.r2d2.to/api/web/status/:id` body, or null for any other tweet id. */
export function nitterTweetStatusResponse(postId) {
    if (postId !== X_GIF_POST_ID && postId !== X_VIDEO_POST_ID) return null;
    return {
        code: 0,
        data: {
            tweet: {
                id: postId,
                threadId: '0',
                replyId: '0',
                user: {
                    id: '3143055289',
                    username: 'AinuxA',
                    fullname: 'AinuxA',
                    location: '',
                    website: '',
                    bio: '',
                    userPic: '',
                    banner: '',
                    pinnedTweet: 0,
                    following: 0,
                    followers: 0,
                    tweets: 0,
                    likes: 0,
                    media: 0,
                    verifiedType: 'None',
                    protected: false,
                    suspended: false,
                    joinDate: 1700000000,
                },
                text: postId === X_GIF_POST_ID ? 'GM' : 'Video test',
                time: Math.floor((Date.now() - HOUR) / 1000),
                reply: [],
                pinned: false,
                hasThread: false,
                available: true,
                tombstone: '',
                location: '',
                source: '',
                stats: { replies: 0, retweets: 0, likes: 0, quotes: 0, views: 12 },
                retweet: null,
                quote: null,
                card: null,
                poll: null,
                media: null,
                history: null,
                note: null,
                isAd: false,
                isAI: false,
            },
            before: { tweets: [] },
            after: { tweets: [], hasMore: false, cursor: '' },
            replies: { beginning: true, top: '', bottom: '', tweets: [] },
        },
    };
}

/** `GET firefly.r2d2.to/token/search?coingecko_id=…` body, or null for any other coin. */
export function tokenSearchResponse(coingeckoId) {
    if (coingeckoId !== TOKEN_COIN_ID) return null;
    return {
        success: true,
        data: {
            id: TOKEN_COIN_ID,
            chainId: 1,
            address: TOKEN_ADDRESS,
            symbol: TOKEN_SYMBOL,
            name: TOKEN_NAME,
            price: 1.25,
            type: 'FungibleToken',
            logoURL: IMAGE,
            rank: 999,
            platform_info: [
                { chain_name: 'ethereum', token_address: TOKEN_ADDRESS, decimals: 18, swap: 1, chain_id: 1 },
            ],
        },
    };
}

function account(uid, displayName) {
    return { uid, displayName, avatar: IMAGE };
}

/** `GET /v2/wallet/profileinfo?uid=…|twitterHandle=…|walletAddress=…` body, or null for any non-fixture identity. */
export function profileInfoResponse(uid, twitterHandle, walletAddress) {
    const base = {
        walletProfiles: [],
        solanaWalletProfiles: [],
        lensProfilesV3: [],
        farcasterProfiles: [],
        twitterProfiles: [],
        bskyProfiles: [],
    };
    const normalizedWallet = walletAddress?.toLowerCase();
    if (normalizedWallet === WALLET_SHORT_ENS_ADDRESS || normalizedWallet === WALLET_LONG_ENS_ADDRESS) {
        const ens = normalizedWallet === WALLET_LONG_ENS_ADDRESS ? WALLET_LONG_ENS_NAMES : WALLET_SHORT_ENS_NAMES;
        return {
            code: 0,
            data: {
                ...base,
                walletProfiles: [
                    {
                        address: normalizedWallet,
                        ens,
                        primary_ens: ens[0],
                        blockchain: 'ethereum',
                        is_connected: false,
                        verifiedSources: [],
                        avatar: IMAGE,
                    },
                ],
            },
        };
    }
    if (
        twitterHandle === X_POISONED_NITTER_HANDLE ||
        twitterHandle === X_NITTER_MISS_HANDLE ||
        twitterHandle === X_MISSING_HANDLE
    ) {
        return { code: 0, data: base };
    }
    if (uid === PROFILE_WITH_LENS_UID) {
        return {
            code: 0,
            data: {
                ...base,
                fireflyAccountId: uid,
                account: account(uid, 'Hermetic taker'),
                fireflyLens: [
                    {
                        id: PROFILE_LENS_ACCOUNT,
                        ownedBy: PROFILE_LENS_ACCOUNT,
                        nameSpace: 'lens',
                        localName: 'hermetic-taker',
                        fullHandle: 'lens/hermetic-taker',
                    },
                ],
            },
        };
    }
    if (uid?.startsWith(PROBE_UID_PREFIX)) {
        return { code: 0, data: { ...base, fireflyAccountId: uid, account: account(uid, PROBE_DISPLAY_NAME) } };
    }
    if (uid === PROFILE_WITHOUT_LENS_UID) {
        return { code: 0, data: { ...base, fireflyAccountId: uid, account: account(uid, 'Hermetic lurker') } };
    }
    if (uid === PROFILE_WITH_WALLETS_UID) {
        return {
            code: 0,
            data: {
                ...base,
                fireflyAccountId: uid,
                account: account(uid, 'Hermetic holder'),
                walletProfiles: [
                    {
                        address: PROFILE_WITH_WALLETS_EVM,
                        blockchain: 'ethereum',
                        dataSource: 'privy',
                        ens: [],
                        is_connected: false,
                        verifiedSources: [],
                    },
                ],
                solanaWalletProfiles: [
                    {
                        address: PROFILE_WITH_WALLETS_SOLANA,
                        blockchain: 'solana',
                        dataSource: 'privy',
                        ens: [],
                        is_connected: false,
                        verifiedSources: [],
                    },
                ],
            },
        };
    }
    return null;
}

/** A Lens post in the shape of the `FireflyLensPost(s)` queries, carrying an ETH perps-market context. */
export function takePost() {
    return {
        __typename: 'Post',
        id: TAKE_POST_ID,
        author: {
            address: PROFILE_LENS_ACCOUNT,
            owner: PROFILE_LENS_ACCOUNT,
            username: {
                localName: 'hermetic-taker',
                namespace: '0x1aA55B9042f08f45825dC4b651B64c9F98Af4615',
                value: 'lens/hermetic-taker',
            },
            metadata: { name: 'Hermetic taker', bio: null, picture: IMAGE, attributes: [] },
            operations: null,
            hasSubscribed: false,
        },
        slug: TAKE_POST_ID,
        isEdited: false,
        isDeleted: false,
        timestamp: new Date(Date.now() - HOUR).toISOString(),
        contentUri: '',
        feed: { address: '0xcB5E109FFC0E15565082d78E68dDDf2573703580', group: null },
        app: { address: FIREFLY_APP, metadata: { name: 'Firefly' } },
        metadata: {
            __typename: 'TextOnlyMetadata',
            content: TAKE_POST_CONTENT,
            locale: 'en-US',
            tags: ['ltp1', 'ltp1/type/hyperliquid-perp-market', 'ltp1/entity/ETH'],
            attributes: [
                {
                    key: 'ltp1.context',
                    value: JSON.stringify({
                        version: '1.0',
                        contexts: [
                            {
                                type: 'hyperliquid-perp-market',
                                id: 'hyperliquid:mainnet:perp:1',
                                platform: 'hyperliquid',
                                categories: ['derivatives/perpetuals'],
                                asset: 1,
                                market: { name: 'ETH' },
                            },
                        ],
                    }),
                },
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

/** A Lens post carrying a Polymarket market context for LONG_EVENT_*. */
export function predictionTakePost() {
    return {
        ...takePost(),
        id: PREDICTION_TAKE_POST_ID,
        slug: PREDICTION_TAKE_POST_ID,
        metadata: {
            __typename: 'TextOnlyMetadata',
            content: PREDICTION_TAKE_POST_CONTENT,
            locale: 'en-US',
            tags: [
                'ltp1',
                'ltp1/category/prediction-market',
                'ltp1/platform/polymarket',
                'ltp1/type/polymarket-market',
            ],
            attributes: [
                {
                    key: 'ltp1.context',
                    value: JSON.stringify({
                        version: '1.0',
                        contexts: [
                            {
                                type: 'polymarket-market',
                                id: `polymarket:event:${LONG_EVENT_ID}`,
                                platform: 'polymarket',
                                categories: ['prediction-market'],
                                data: {
                                    market: {
                                        id: LONG_EVENT_ID,
                                        slug: LONG_EVENT_SLUG,
                                        title: LONG_EVENT_TITLE,
                                        icon: IMAGE,
                                        version: 'v1',
                                        gameId: '',
                                    },
                                },
                            },
                        ],
                    }),
                },
            ],
        },
    };
}

/** `GET /v1/polymarket/event/detail?slug=…` body for the long-slug event, or null for any other slug. */
export function polymarketEventResponse(slug) {
    if (slug !== LONG_EVENT_SLUG) return null;
    const start = new Date(Date.now() - 2 * HOUR).toISOString();
    const end = new Date(Date.now() + 30 * 24 * HOUR).toISOString();
    return {
        code: 0,
        data: {
            id: LONG_EVENT_ID,
            ticker: LONG_EVENT_SLUG,
            slug: LONG_EVENT_SLUG,
            title: LONG_EVENT_TITLE,
            description: '',
            startDate: start,
            creationDate: start,
            endDate: end,
            image: IMAGE,
            icon: IMAGE,
            active: true,
            closed: false,
            archived: false,
            new: false,
            volume: 1000,
            markets: [
                {
                    id: '1',
                    question: LONG_EVENT_TITLE,
                    conditionId: LONG_EVENT_CONDITION_ID,
                    slug: LONG_EVENT_SLUG,
                    endDate: end,
                    startDate: start,
                    image: IMAGE,
                    icon: IMAGE,
                    outcomes: '["Yes","No"]',
                    outcomePrices: '["0.42","0.58"]',
                    clobTokenIds: '["11","12"]',
                    active: true,
                    closed: false,
                    archived: false,
                    volume: '1000',
                    umaResolutionStatuses: '[]',
                    version: 'v1',
                },
            ],
        },
    };
}
