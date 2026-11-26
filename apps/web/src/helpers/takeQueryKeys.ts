import { Source } from '@dimensiondev/enums';

/**
 * Every Takes list (the surfaces and the Home / profile feeds) shares this
 * prefix: publishing a Take or a Take reply invalidates it (`crossPost`).
 */
const TAKES_ROOT = ['posts', Source.Lens, 'takes'] as const;
/** Reply lists under a Take or a legacy comment, keyed by the parent post. */
const TAKE_REPLIES_ROOT = ['posts', Source.Lens, 'take-replies'] as const;
/** The viewer's own Polymarket position, attached to a prediction-event Take or Take reply. */
const PREDICTION_REPLY_POSITION_WALLETS_ROOT = [Source.Prediction, 'take-reply-position-wallets'] as const;
const PREDICTION_REPLY_POSITION_ROOT = [Source.Prediction, 'take-reply-position'] as const;

export const takeQueryKeys = {
    lists: () => [...TAKES_ROOT],
    /** A Takes surface: the Takes tab of one prediction event, perps market or token. */
    surface: (scope: string) => [...TAKES_ROOT, 'surface', scope],
    discover: () => [...TAKES_ROOT, 'feed', 'discover'],
    following: (scope: string) => [...TAKES_ROOT, 'feed', 'following', scope],
    author: (account: string) => [...TAKES_ROOT, 'feed', 'author', account],

    replies: () => [...TAKE_REPLIES_ROOT],
    repliesOf: (postId: string) => [...TAKE_REPLIES_ROOT, postId],

    predictionReplyPositionWallets: () => [...PREDICTION_REPLY_POSITION_WALLETS_ROOT],
    predictionReplyPositionWalletsOf: (platform: string, eventIds: string, profileId: string | number | undefined) => [
        ...PREDICTION_REPLY_POSITION_WALLETS_ROOT,
        platform,
        eventIds,
        profileId,
    ],
    predictionReplyPosition: () => [...PREDICTION_REPLY_POSITION_ROOT],
    predictionReplyPositionOf: (eventSlug: string | undefined, proxyAddress: string) => [
        ...PREDICTION_REPLY_POSITION_ROOT,
        eventSlug,
        proxyAddress,
    ],

    /** The live author badge, one per author and target (the Takes filter reads the same cache). */
    liveBadge: (author: string | null, targetKey: string | null) => ['take-live-badge', author, targetKey],
    authorWallets: (lensAccount: string) => ['take-author-wallets', lensAccount],
    polymarketProxyWallet: (evm: string) => ['polymarket-proxy-wallet', evm],
    hyperliquidClearinghouseState: (evm: string, dex: string) => ['hyperliquid-clearinghouse-state', evm, dex],
    walletTokenAssets: (address: string, chainId: number) => ['wallet-token-assets', address, chainId],
    perpsSparkline: (coin: string) => ['take-perps-sparkline', coin],

    /** SHA-256 tag digests (Web Crypto); deterministic, so cached for the session. */
    perpsEntityDigest: (assetIndex: number) => ['ltp1-perps-entity-digest', assetIndex],
    assetDigest: (assetId: string) => ['ltp1-asset-digest', assetId],
    polymarketEventEntityTag: (eventId: string | null) => ['ltp1-polymarket-event-entity', eventId],
};
