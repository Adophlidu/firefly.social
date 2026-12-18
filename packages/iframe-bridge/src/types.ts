// EVM RPC methods can return various JSON-RPC value types
// According to EIP-1193 and JSON-RPC 2.0 specification
export type EvmRpcResult = string | number | boolean | null | unknown[] | Record<string, unknown>;

/** Default window a bridge request waits for its response before rejecting. */
export const DEFAULT_REQUEST_TIMEOUT_MS = 3 * 60 * 1000;

export type ComposeResult = Record<string, string | null> | void;

export enum SolanaMethod {
    SignMessage = 'SignMessage',
    SignAndSendTransaction = 'SignAndSendTransaction',
    SignAndSendAllTransactions = 'SignAllTransactions',
    SignTransaction = 'SignTransaction',
}

export interface SolanaRequestArguments {
    [SolanaMethod.SignMessage]: {
        message: string;
    };
    [SolanaMethod.SignAndSendTransaction]: {
        transaction: string;
    };
    [SolanaMethod.SignTransaction]: {
        transaction: string;
    };
    [SolanaMethod.SignAndSendAllTransactions]: {
        transactions: string[];
    };
}

export interface SolanaRequestArgument<M extends SolanaMethod = SolanaMethod> {
    method: M;
    params: {
        [SolanaMethod.SignMessage]: SolanaRequestArguments[SolanaMethod.SignMessage];
        [SolanaMethod.SignAndSendTransaction]: SolanaRequestArguments[SolanaMethod.SignAndSendTransaction];
        [SolanaMethod.SignAndSendAllTransactions]: SolanaRequestArguments[SolanaMethod.SignAndSendAllTransactions];
        [SolanaMethod.SignTransaction]: SolanaRequestArguments[SolanaMethod.SignTransaction];
    }[M];
}

export type SolanaResponse<M extends SolanaMethod = SolanaMethod> = {
    [SolanaMethod.SignMessage]: string;
    [SolanaMethod.SignAndSendTransaction]: string;
    [SolanaMethod.SignTransaction]: string;
    [SolanaMethod.SignAndSendAllTransactions]: string[];
}[M];

// Simplified Chars type for iframe bridge use
// For full Chars type support, use the main project types
export type Chars = string;

/**
 * A compose @-mention the campaign already resolved (e.g. wrapped-2026 friend share).
 * `profiles` is one row per social platform Firefly links to that identity so the host
 * can show a cross-at pill for the sources the user is logged into.
 */
export interface ComposeMentionProfile {
    platform_id: string;
    /** FireflyPlatform value: twitter | lens | farcaster | bsky */
    platform: string;
    handle: string;
    name: string;
    hit: boolean;
    score: number;
}

export interface ComposeMention {
    /** Exact `@handle` substring in {@link IframeBridgeRequestArguments}'s COMPOSE `text`. */
    content: string;
    profiles: ComposeMentionProfile[];
}

// Polymarket share-image params, mirrored structurally from
// apps/web/src/helpers/polymarketShareImage.ts so the wallet iframe can ask the host (web) to render
// the card (the host forwards it to its server renderer). Kept self-contained (no app imports).
export interface PolymarketShareBridgeIdentity {
    displayName: string;
    avatarUrl?: string;
}

export interface PolymarketShareBridgeSportTeam {
    name: string;
    logo?: string;
}

export interface PolymarketShareBridgeSportInfo {
    home: PolymarketShareBridgeSportTeam;
    away: PolymarketShareBridgeSportTeam;
    score?: [number, number];
    predicted: { kind: 'team'; team: PolymarketShareBridgeSportTeam } | { kind: 'draw' };
}

export interface PolymarketSharePositionBridgeParams {
    type: 'position';
    title: string;
    outcome: string;
    status: 'active' | 'won' | 'lost';
    pnlRate: number;
    totalCost: number;
    avgPrice: number;
    currentPnl?: number;
    identity: PolymarketShareBridgeIdentity;
    imageUrl?: string;
    sport?: PolymarketShareBridgeSportInfo;
    variant?: 'timeline';
    /**
     * Event slug for the host to resolve sports context (teams/score) on demand, since the wallet
     * can't build `sport` itself. Ignored when `sport` is already provided.
     */
    eventSlug?: string;
}

export interface PolymarketShareWinningsBridgeItem {
    title: string;
    cost: number;
    won: number;
    pnlRate: number;
    image?: string;
}

export interface PolymarketShareWinningsBridgeParams {
    type: 'winnings';
    totalWon: number;
    items: PolymarketShareWinningsBridgeItem[];
    identity: PolymarketShareBridgeIdentity;
}

export type PolymarketShareBridgeParams = PolymarketSharePositionBridgeParams | PolymarketShareWinningsBridgeParams;

/**
 * Media the DM iframe hands to the host's preview-media modal. Structurally mirrors the host's
 * `AttachmentType` union without importing it — the bridge package must stay app-free, and the
 * host narrows the strings back to its own enum when it handles the request.
 */
export interface DmPreviewMediaItem {
    type: 'Image' | 'Video';
    uri: string;
    coverUri?: string;
    width?: number;
    height?: number;
}

/**
 * A Firefly identity as the DM app sends it across the bridge, e.g. `{ source: 'Lens', id: '0x…' }`.
 * A narrowed stand-in for the host's `FireflyIdentity`, which the host re-widens on receipt — the
 * bridge package must stay app-free, as with {@link DmPreviewMediaItem}.
 */
export interface DmBridgeIdentity {
    source: string;
    id: string;
}

/**
 * How the host's signed-in account relates to the DM peer's social profile. The DM app renders its
 * Follow/Mute menu labels from this rather than from any chat-side field, because the actions
 * target the social profile and not the conversation.
 */
export interface DmProfileRelation {
    following: boolean;
    muted: boolean;
}

/**
 * The slice of the host's `TipsSuccessResult` the DM app needs to post the tip message. Mirrored
 * structurally (never imported) for the same reason as {@link DmPreviewMediaItem}.
 */
export interface DmTipResult {
    amount: string;
    hash: string;
    token: {
        id: string;
        symbol: string;
        chainId: number;
    };
}

/** Why the host will not open its tip modal for this peer at all. */
export type DmTipIneligibleReason =
    /** Tipping is switched off on the host. */
    | 'tips-disabled'
    /** The peer is one of the signed-in user's own profiles, or one linked to them. */
    | 'self-tip'
    /** No wallet is linked to the peer. The host has already told the user so — do not repeat it. */
    | 'no-wallet';

/**
 * The host refused to offer the tip, as opposed to the user opening the modal and closing it
 * without sending (which stays `null`). The DM app cannot reach this verdict itself: it only knows
 * the active account, while the host screens the peer against every profile linked to the user.
 */
export interface DmTipIneligible {
    ineligible: true;
    reason: DmTipIneligibleReason;
}

/** Narrows a {@link IframeBridgeMethod.DM_REQUEST_TIP} answer to the host's refusal. */
export function isDmTipIneligible(result: DmTipResult | DmTipIneligible | null): result is DmTipIneligible {
    return !!result && 'ineligible' in result;
}

export enum IframeBridgeMethod {
    // firefly.social
    COMPOSE = 'compose',
    LOGIN = 'login',
    NAVIGATE = 'navigate',
    /**
     * An embedded app asks the host to open the mobile navigation drawer. Used on routes that
     * have no NavigatorBar of their own (messages, chat), where the phone otherwise cannot reach
     * SideBarForMobile.
     */
    OPEN_SIDEBAR = 'open_sidebar',
    ENQUEUE_MESSAGE = 'enqueueMessage',
    DOWNLOAD_APP = 'downloadApp',
    /** Hotpot (and similar iframes) ask the host to follow an X account with the bound Twitter session. */
    FOLLOW_TWITTER = 'follow_twitter',
    REPOST_TWITTER = 'repost_twitter',
    /** Hotpot (and similar iframes) ask whether the host has a usable X session, so they can gate X actions. */
    IS_TWITTER_LOGGED_IN = 'is_twitter_logged_in',
    /** A campaign wrote the site's locale cookie: the host follows once the campaign closes. */
    CHANGE_LANGUAGE = 'change_language',

    // firefly.social/wallet-iframe
    FIREFLY_WALLET_NAVIGATE = 'firefly_wallet_navigate',
    FIREFLY_WALLET_OPEN = 'firefly_wallet_open',
    FIREFLY_WALLET_CLOSE = 'firefly_wallet_close',
    FIREFLY_WALLET_EVM_RPC = 'evm_rpc',
    FIREFLY_WALLET_SOLANA_RPC = 'solana_rpc',
    FIREFLY_WALLET_AUTHORIZED = 'firefly_wallet_authorized',
    FIREFLY_WALLET_VISIBILITY = 'firefly_wallet_visibility',
    FIREFLY_WALLET_SIGN_MESSAGE = 'firefly_wallet_sign_message',
    FIREFLY_WALLET_ADD_SESSION_SIGNER = 'firefly_wallet_add_session_signer',
    FIREFLY_WALLET_NOTIFY = 'firefly_wallet_notify',
    FIREFLY_WALLET_EXECUTE_PERPS_MODIFY_ORDER = 'firefly_wallet_execute_perps_modify_order',
    FIREFLY_WALLET_REFRESH = 'firefly_wallet_refresh',
    FIREFLY_WALLET_SKIP_WALLET_AUTH = 'firefly_wallet_skip_wallet_auth',
    /** Wallet iframe asks the host to play a full-screen confetti animation (the iframe canvas is clipped to its box). */
    FIREFLY_WALLET_CONFETTI = 'firefly_wallet_confetti',
    /** Wallet iframe asks the host to render a Polymarket share image (server-rendered by the host) and return a PNG data URL. */
    FIREFLY_WALLET_GENERATE_SHARE_IMAGE = 'firefly_wallet_generate_share_image',
    /**
     * Wallet iframe asks the host to read the clipboard. Chrome never shows the clipboard-read
     * permission prompt for an iframe-initiated `navigator.clipboard.readText()`, so the wallet
     * asks the host, whose read goes through the normal prompt (and is silent once granted).
     */
    FIREFLY_WALLET_READ_CLIPBOARD = 'firefly_wallet_read_clipboard',
    /**
     * Host asks the wallet iframe for the payment PIN hash that a Safe submission the host sends
     * itself (a Cards pull or buyback) must carry. The wallet runs its own PIN check: it answers
     * `null` at once while the PIN feature is off or the user has no PIN, and otherwise opens its
     * panel and prompts.
     */
    FIREFLY_WALLET_REQUEST_PIN_CODE_HASH = 'firefly_wallet_request_pin_code_hash',
    /**
     * Wallet iframe tells the host whether the perps order form is on screen. The perps terminal
     * hides its own Long / Short while the form shows, and brings them back when the trader leaves
     * the form for another wallet page, where they are the way back to it.
     */
    FIREFLY_WALLET_PERPS_ORDER_FORM = 'firefly_wallet_perps_order_form',

    // firefly.social/dm-iframe
    /**
     * DM iframe asks the host to renew the Lens session and write it back to the shared
     * `lens-state` storage, then hands the fresh token back. Keeps the Lens SDK and Privy out of
     * the DM bundle; the normal read path is a same-origin localStorage read, not this RPC.
     */
    DM_REFRESH_LENS_SESSION = 'dm_refresh_lens_session',
    /** DM iframe asks the host to open its TipsModal, and resolves once a tip succeeds. */
    DM_REQUEST_TIP = 'dm_request_tip',
    /** DM iframe asks the host to open its full-screen media preview. */
    DM_OPEN_PREVIEW_MEDIA = 'dm_open_preview_media',
    /**
     * DM iframe asks the host how the signed-in account relates to the peer's social profile, so
     * the conversation menu can label its Follow/Mute items. Answers `null` when the host cannot
     * say — nobody signed in to that network, or the lookup failed.
     */
    DM_GET_PROFILE_RELATION = 'dm_get_profile_relation',
    /** DM iframe asks the host to follow or unfollow the peer's social profile. */
    DM_TOGGLE_FOLLOW = 'dm_toggle_follow',
    /** DM iframe asks the host to mute or unmute the peer's social profile. */
    DM_TOGGLE_MUTE = 'dm_toggle_mute',

    // firefly.social/masko-iframe
    MASKO_PLAY_ANIMATION = 'masko_play_animation',
    MASKO_SHOW_TEXT = 'masko_show_text',

    // firefly.social/mystery-box-iframe
    ENABLE_SYNC_SESSION = 'enable_sync_session',

    // firefly.social/chat-iframe
    /**
     * Chat iframe tells the host an agent turn finished while the user was not
     * actively watching, so the host can raise an in-app notification card.
     * Fire-and-forget — the host decides whether and when to show it.
     */
    CHAT_NOTIFICATION = 'chat_notification',
    /**
     * Chat iframe asks the host to open the Firefly Wallet order form for a perps market (the
     * Long / Short buttons on a perps card). The host builds the wallet path itself, so the chat
     * frame never gets to navigate the wallet freely.
     */
    CHAT_OPEN_PERPS_ORDER = 'chat_open_perps_order',
}

export interface IframeBridgeMessage {
    type: 'iframe-bridge-request' | 'iframe-bridge-response';
    method: IframeBridgeMethod;
    id: string;
    params?: unknown;
    payload?: {
        result?: unknown;
        error?: string;
    };
}

export interface IframeBridgeRequestOptions {
    awaitResponse?: boolean;
    /** When the host page targets a specific child iframe (e.g. wallet), pass its element id. */
    targetIframeId?: string;
    /**
     * How long to wait for the response before rejecting, in milliseconds. Defaults to
     * {@link DEFAULT_REQUEST_TIMEOUT_MS}, which suits a request the host answers on its own.
     * Raise it for a method that waits on a person — a modal they have to work through, a wallet
     * approval — where timing out would abandon an operation that then succeeds anyway.
     */
    timeoutMs?: number;
}

export interface IframeBridgeRequestArguments {
    [IframeBridgeMethod.COMPOSE]: {
        text: Chars;
        /** Remote images (e.g. the FW-7696 position share image) the host fetches and attaches to the compose editor. */
        imageUrls?: string[];
        /**
         * Cross-at (or single-platform) mentions already resolved by the iframe. The host splices
         * each `content` out of `text` into a mention node with these profiles. Optional and
         * additive: a host that predates it leaves `@handle` as plain text.
         */
        mentions?: ComposeMention[];
        /**
         * When set with {@link tweetId}, the host opens Compose as a quote or reply to that X post
         * (using the bound Twitter session) instead of a plain root compose.
         */
        type?: 'compose' | 'quote' | 'reply';
        /** X status id for quote / reply. Ignored when `type` is omitted or `'compose'`. */
        tweetId?: string;
    };
    [IframeBridgeMethod.REPOST_TWITTER]: {
        /** X status id to repost with the bound Twitter session. */
        tweetId: string;
    };
    [IframeBridgeMethod.FOLLOW_TWITTER]: {
        /** X handle without `@` (e.g. `thefireflyapp`). */
        handle: string;
    };
    [IframeBridgeMethod.IS_TWITTER_LOGGED_IN]: {};
    /** The `Locale` value written to the cookie. */
    [IframeBridgeMethod.CHANGE_LANGUAGE]: { locale: string };
    [IframeBridgeMethod.ENQUEUE_MESSAGE]: {
        type: 'success' | 'error' | 'info' | 'warning';
        message: string;
        duration?: number;
        /**
         * Technical detail behind an error — a stack, or the upstream response body an API error
         * carries. `message` is what the user reads; this is what the host's error snackbar can
         * expand and report. Optional and additive: a host that predates it simply ignores it.
         */
        detail?: string;
        /** Secondary line under `message` (e.g. that a URL is on the clipboard). */
        description?: string;
        /**
         * When set, the host shows an open-link action that opens this URL.
         * Optional and additive: a host that predates it simply ignores it.
         */
        href?: string;
        /**
         * Localized label for the `href` action; the host falls back to "Open link".
         * A same-origin `href` opens in the current tab, any other in a new one.
         */
        actionLabel?: string;
    };
    [IframeBridgeMethod.LOGIN]: {
        source?: string;
        forceOpen?: boolean;
    };
    [IframeBridgeMethod.DOWNLOAD_APP]: {};
    [IframeBridgeMethod.FIREFLY_WALLET_NAVIGATE]: {
        path: string;
        replace?: boolean;
        /**
         * Wait for the wallet iframe's bridge to be authorized before forwarding the
         * navigation — needed when the sender can race a just-mounted wallet. Optional
         * and additive: a host that predates it simply ignores it.
         */
        waitForAuthorization?: boolean;
    };
    [IframeBridgeMethod.FIREFLY_WALLET_OPEN]: {};
    [IframeBridgeMethod.FIREFLY_WALLET_CLOSE]: {};
    [IframeBridgeMethod.FIREFLY_WALLET_EVM_RPC]: {
        method: string;
        params?: unknown[] | object;
        /** Wallet address to use when the wallet iframe asks the host app to sign with an external wallet. */
        walletAddress?: string;
        /** Hostname for embedded-wallet approval UI (e.g. window.location.hostname) */
        requestOrigin?: string;
    };
    [IframeBridgeMethod.FIREFLY_WALLET_SOLANA_RPC]: SolanaRequestArgument;
    [IframeBridgeMethod.FIREFLY_WALLET_AUTHORIZED]: {};
    [IframeBridgeMethod.NAVIGATE]: {
        path: string;
        replace?: boolean;
        external?: boolean;
    };
    [IframeBridgeMethod.OPEN_SIDEBAR]: {};
    [IframeBridgeMethod.FIREFLY_WALLET_VISIBILITY]: {
        visible: boolean;
    };
    [IframeBridgeMethod.FIREFLY_WALLET_SIGN_MESSAGE]: {
        chainId: string;
        address: string;
        message: string;
    };
    [IframeBridgeMethod.FIREFLY_WALLET_ADD_SESSION_SIGNER]: {
        address: string;
        signers: Array<{
            signerId: string;
            policyIds?: string[];
        }>;
    };
    [IframeBridgeMethod.FIREFLY_WALLET_NOTIFY]: {
        type: string;
        data?: unknown;
    };
    [IframeBridgeMethod.FIREFLY_WALLET_EXECUTE_PERPS_MODIFY_ORDER]: {
        encodedIntent: string;
    };
    [IframeBridgeMethod.FIREFLY_WALLET_REFRESH]: {};
    [IframeBridgeMethod.DM_REFRESH_LENS_SESSION]: {
        /** Wallet address of the account whose session is stale; the host refuses a mismatch. */
        account: string;
    };
    [IframeBridgeMethod.DM_REQUEST_TIP]: {
        /** Firefly identity of the tip recipient, e.g. `{ source: 'Lens', id: '0x…' }`. */
        identity: DmBridgeIdentity;
        /** Recipient handle, shown by the host's tip modal. */
        handle: string | null;
    };
    [IframeBridgeMethod.DM_OPEN_PREVIEW_MEDIA]: {
        index: number;
        source: string;
        medias: DmPreviewMediaItem[];
    };
    [IframeBridgeMethod.DM_GET_PROFILE_RELATION]: {
        /** Firefly identity of the peer, e.g. `{ source: 'Lens', id: '0x…' }`. */
        identity: DmBridgeIdentity;
        /** Peer handle, used by the host for diagnostics only. */
        handle: string | null;
    };
    [IframeBridgeMethod.DM_TOGGLE_FOLLOW]: {
        identity: DmBridgeIdentity;
        /** Peer handle, named in the host's own copy where it needs one. */
        handle: string | null;
        /**
         * The follow state the DM app is currently showing. The host toggles away from it rather
         * than re-reading the relation, so the action always matches the label the user clicked.
         */
        currentlyFollowing: boolean;
    };
    [IframeBridgeMethod.DM_TOGGLE_MUTE]: {
        identity: DmBridgeIdentity;
        handle: string | null;
        /** The mute state the DM app is currently showing; see `currentlyFollowing`. */
        currentlyMuted: boolean;
    };
    [IframeBridgeMethod.MASKO_PLAY_ANIMATION]: {
        motionType: number;
    };
    [IframeBridgeMethod.MASKO_SHOW_TEXT]: {
        text: string;
    };
    [IframeBridgeMethod.ENABLE_SYNC_SESSION]: {};
    [IframeBridgeMethod.CHAT_NOTIFICATION]: {
        /** eve session id, so the card can deep-link to the thread. */
        sessionId: string;
        /** One-line preview of the assistant reply, shown as the card body. */
        summary: string;
        /** Session title if the iframe already knows it; the host falls back to its own lookup. */
        title?: string;
    };
    [IframeBridgeMethod.CHAT_OPEN_PERPS_ORDER]: {
        /** Raw Hyperliquid market name: `BTC`, or `xyz:TSLA` for a builder-deployed dex. */
        coin: string;
        direction: 'buy' | 'sell';
    };
    [IframeBridgeMethod.FIREFLY_WALLET_SKIP_WALLET_AUTH]: {
        skip: boolean;
    };
    [IframeBridgeMethod.FIREFLY_WALLET_CONFETTI]: {};
    [IframeBridgeMethod.FIREFLY_WALLET_GENERATE_SHARE_IMAGE]: {
        params: PolymarketShareBridgeParams;
    };
    [IframeBridgeMethod.FIREFLY_WALLET_READ_CLIPBOARD]: {};
    [IframeBridgeMethod.FIREFLY_WALLET_REQUEST_PIN_CODE_HASH]: {
        /** The backend refused the submission for lacking a PIN (2653): prompt even when the status says none is set. */
        forceRequired?: boolean;
    };
    [IframeBridgeMethod.FIREFLY_WALLET_PERPS_ORDER_FORM]: {
        open: boolean;
    };
}

/**
 * FIREFLY_WALLET_NOTIFY `type: 'position-operation'` data shapes. `data` stays
 * `unknown` on the wire (wallet and web deploy independently), but senders must
 * build these exact shapes and receivers narrow them defensively (FW-8150).
 */
export interface FireflyWalletPositionOperationSellData {
    action: 'sell';
    /** The seller's Polymarket proxy address. */
    address: string;
    conditionId: string;
    tokenId?: string;
    outcomeLabel?: string;
    /** Executed fill size (shares), falling back to the requested amount. */
    shares: number;
    fullSell?: boolean;
}
export interface FireflyWalletPositionOperationBuyData {
    action: 'buy';
    address: string;
}

/**
 * FIREFLY_WALLET_NOTIFY `type` the wallet sends once after a Cards deposit, withdraw, transfer or
 * buyback accept moved cash into or out of the Renaiss Safe; the host refreshes its Cards queries.
 */
export const CARDS_WALLET_CHANGED_EVENT = 'CARDS_WALLET_CHANGED';

/** FIREFLY_WALLET_NOTIFY `data` of {@link CARDS_WALLET_CHANGED_EVENT}. */
export interface CardsWalletChangedData {
    kind: 'deposit' | 'withdraw' | 'transfer' | 'buyback';
    /** The transaction hash, when the operation produced one. */
    hash?: string;
}

/**
 * FIREFLY_WALLET_NOTIFY `type` the wallet sends while one of its own flows must not be cut short
 * (its payment PIN prompt is open, a Cards transfer is still being settled): the host counts it
 * like a request it is waiting on, so its standby reload of the iframe waits too. Sent again with
 * `busy: false` when the flow ends; an iframe that boots afresh clears every hold it left behind.
 */
export const WALLET_BUSY_EVENT = 'WALLET_BUSY';

/** FIREFLY_WALLET_NOTIFY `data` of {@link WALLET_BUSY_EVENT}. */
export interface WalletBusyData {
    busy: boolean;
    reason: 'pin-code' | 'cards-transfer';
}

export interface IframeBridgeResponseResult {
    [IframeBridgeMethod.COMPOSE]: Record<string, string | null> | void;
    [IframeBridgeMethod.ENQUEUE_MESSAGE]: void;
    [IframeBridgeMethod.LOGIN]: void;
    [IframeBridgeMethod.DOWNLOAD_APP]: void;
    /**
     * `true` when follow succeeded. `null` when the host could not attempt it (no Twitter
     * session — login modal was opened instead).
     */
    [IframeBridgeMethod.FOLLOW_TWITTER]: { followed: true } | null;
    /** Null when X login is required; failures reject the request. */
    [IframeBridgeMethod.REPOST_TWITTER]: { reposted: true } | null;
    /** Whether the host currently has an X session that can follow / repost. */
    [IframeBridgeMethod.IS_TWITTER_LOGGED_IN]: { loggedIn: boolean };
    [IframeBridgeMethod.CHANGE_LANGUAGE]: void;
    [IframeBridgeMethod.FIREFLY_WALLET_NAVIGATE]: void;
    [IframeBridgeMethod.FIREFLY_WALLET_OPEN]: void;
    [IframeBridgeMethod.FIREFLY_WALLET_CLOSE]: void;
    [IframeBridgeMethod.FIREFLY_WALLET_EVM_RPC]: EvmRpcResult;
    [IframeBridgeMethod.FIREFLY_WALLET_SOLANA_RPC]: SolanaResponse;
    [IframeBridgeMethod.FIREFLY_WALLET_AUTHORIZED]: void;
    [IframeBridgeMethod.NAVIGATE]: void;
    [IframeBridgeMethod.OPEN_SIDEBAR]: void;
    [IframeBridgeMethod.FIREFLY_WALLET_VISIBILITY]: void;
    [IframeBridgeMethod.FIREFLY_WALLET_SIGN_MESSAGE]: string;
    [IframeBridgeMethod.FIREFLY_WALLET_ADD_SESSION_SIGNER]: void;
    [IframeBridgeMethod.FIREFLY_WALLET_NOTIFY]: void;
    [IframeBridgeMethod.FIREFLY_WALLET_EXECUTE_PERPS_MODIFY_ORDER]: void;
    [IframeBridgeMethod.FIREFLY_WALLET_REFRESH]: void;
    [IframeBridgeMethod.DM_REFRESH_LENS_SESSION]: { token: string | null };
    /**
     * The confirmed tip; a {@link DmTipIneligible} marker when the host refuses to offer one at
     * all; `null` when the user opened the modal and closed it without sending.
     */
    [IframeBridgeMethod.DM_REQUEST_TIP]: DmTipResult | DmTipIneligible | null;
    [IframeBridgeMethod.DM_OPEN_PREVIEW_MEDIA]: void;
    /** The relation, or `null` when the host cannot say — see the method's own note. */
    [IframeBridgeMethod.DM_GET_PROFILE_RELATION]: DmProfileRelation | null;
    /**
     * The follow state after the toggle. `null` means nothing changed and nothing is wrong: the
     * host opened its login modal instead, so the DM app stays quiet.
     */
    [IframeBridgeMethod.DM_TOGGLE_FOLLOW]: { following: boolean } | null;
    /**
     * The mute state after the toggle. `null` as for {@link IframeBridgeMethod.DM_TOGGLE_FOLLOW},
     * and additionally when the user dismissed the host's mute confirmation.
     */
    [IframeBridgeMethod.DM_TOGGLE_MUTE]: { muted: boolean } | null;
    [IframeBridgeMethod.MASKO_PLAY_ANIMATION]: void;
    [IframeBridgeMethod.MASKO_SHOW_TEXT]: void;
    [IframeBridgeMethod.ENABLE_SYNC_SESSION]: void;
    [IframeBridgeMethod.CHAT_NOTIFICATION]: void;
    [IframeBridgeMethod.CHAT_OPEN_PERPS_ORDER]: void;
    [IframeBridgeMethod.FIREFLY_WALLET_SKIP_WALLET_AUTH]: void;
    [IframeBridgeMethod.FIREFLY_WALLET_CONFETTI]: void;
    [IframeBridgeMethod.FIREFLY_WALLET_GENERATE_SHARE_IMAGE]: { dataUrl: string };
    /**
     * The clipboard text, or `null` when the read failed or was denied — an
     * answerable null rather than a rejection, so the iframe can toast on it.
     */
    [IframeBridgeMethod.FIREFLY_WALLET_READ_CLIPBOARD]: { text: string | null };
    [IframeBridgeMethod.FIREFLY_WALLET_REQUEST_PIN_CODE_HASH]: PinCodeHashResult;
    [IframeBridgeMethod.FIREFLY_WALLET_PERPS_ORDER_FORM]: void;
}

/**
 * The answer to FIREFLY_WALLET_REQUEST_PIN_CODE_HASH: the MD5 hash of the PIN the user entered,
 * or `null` with the reason — the PIN feature is off or the user has none (`none`), or the user
 * dismissed the prompt (`cancelled`). An answerable null rather than a rejection, so the host can
 * tell a dismissal from a wallet that failed to answer.
 */
export type PinCodeHashResult = { hash: string; reason?: undefined } | { hash: null; reason: 'none' | 'cancelled' };
