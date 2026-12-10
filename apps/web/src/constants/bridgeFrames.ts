import { IframeBridgeMethod } from '@dimensiondev/iframe-bridge';

/** The same-origin iframes this host mounts and takes bridge requests from. */
export type BridgeFrameKind = 'wallet' | 'dm' | 'chat' | 'activity';

/**
 * What each frame kind may ask the host for: exactly the methods its app sends today. Signing
 * with the host's connected wallet (`FIREFLY_WALLET_EVM_RPC`) and marking the wallet authorized
 * stay with the wallet frame; the metrics passcode flow (`ENABLE_SYNC_SESSION`) and the
 * campaign follow list stay with campaign pages.
 */
export const BRIDGE_FRAME_PERMISSIONS: Readonly<Record<BridgeFrameKind, readonly IframeBridgeMethod[]>> = {
    wallet: [
        IframeBridgeMethod.COMPOSE,
        IframeBridgeMethod.NAVIGATE,
        IframeBridgeMethod.FIREFLY_WALLET_OPEN,
        IframeBridgeMethod.FIREFLY_WALLET_CLOSE,
        IframeBridgeMethod.FIREFLY_WALLET_EVM_RPC,
        IframeBridgeMethod.FIREFLY_WALLET_SOLANA_RPC,
        IframeBridgeMethod.FIREFLY_WALLET_AUTHORIZED,
        IframeBridgeMethod.FIREFLY_WALLET_NOTIFY,
        IframeBridgeMethod.FIREFLY_WALLET_CONFETTI,
        IframeBridgeMethod.FIREFLY_WALLET_GENERATE_SHARE_IMAGE,
        IframeBridgeMethod.FIREFLY_WALLET_READ_CLIPBOARD,
        IframeBridgeMethod.FIREFLY_WALLET_PERPS_ORDER_FORM,
    ],
    dm: [
        IframeBridgeMethod.LOGIN,
        IframeBridgeMethod.NAVIGATE,
        IframeBridgeMethod.OPEN_SIDEBAR,
        IframeBridgeMethod.ENQUEUE_MESSAGE,
        IframeBridgeMethod.DM_REFRESH_LENS_SESSION,
        IframeBridgeMethod.DM_REQUEST_TIP,
        IframeBridgeMethod.DM_OPEN_PREVIEW_MEDIA,
        IframeBridgeMethod.DM_GET_PROFILE_RELATION,
        IframeBridgeMethod.DM_TOGGLE_FOLLOW,
        IframeBridgeMethod.DM_TOGGLE_MUTE,
    ],
    chat: [
        IframeBridgeMethod.LOGIN,
        // The post-draft card's "Edit & publish": opens the composer, the user publishes there.
        IframeBridgeMethod.COMPOSE,
        IframeBridgeMethod.ENQUEUE_MESSAGE,
        IframeBridgeMethod.OPEN_SIDEBAR,
        IframeBridgeMethod.CHAT_NOTIFICATION,
        IframeBridgeMethod.CHAT_OPEN_PERPS_ORDER,
    ],
    // Campaign pages (hotpot, mystery box, prophet, world cup, dota) are separate deployments
    // behind rewrites. Hotpot and the mystery box are the callers we can read; the rest get the
    // same social-and-navigation set, never anything that signs or reports as the wallet.
    activity: [
        IframeBridgeMethod.LOGIN,
        IframeBridgeMethod.COMPOSE,
        IframeBridgeMethod.ENQUEUE_MESSAGE,
        IframeBridgeMethod.DOWNLOAD_APP,
        IframeBridgeMethod.NAVIGATE,
        IframeBridgeMethod.FOLLOW_TWITTER,
        IframeBridgeMethod.REPOST_TWITTER,
        IframeBridgeMethod.IS_TWITTER_LOGGED_IN,
        IframeBridgeMethod.CHANGE_LANGUAGE,
        IframeBridgeMethod.FIREFLY_WALLET_OPEN,
        IframeBridgeMethod.FIREFLY_WALLET_NAVIGATE,
        IframeBridgeMethod.FIREFLY_WALLET_NOTIFY,
        IframeBridgeMethod.ENABLE_SYNC_SESSION,
    ],
};

/** The most accounts one campaign `FOLLOW_ACCOUNTS` notification may follow. */
export const MAX_CAMPAIGN_FOLLOW_ACCOUNTS = 10;
