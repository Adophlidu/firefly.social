'use client';

import { useRouter } from '@bprogress/next';
import type { SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import {
    type EvmRpcResult,
    IframeBridgeMethod,
    iframeBridgeProvider,
    type IframeBridgeRequestArguments,
    type IframeBridgeResponseResult,
    isHttpUrl,
    isSameOriginPath,
    type RequestSender,
    toPerpsWalletPath,
    WALLET_BUSY_EVENT,
    type WalletBusyData,
} from '@dimensiondev/iframe-bridge';
import { readChatPreferences } from '@dimensiondev/utils/chatPreferences';
import { NotImplementedError } from '@dimensiondev/utils/error';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { t } from '@lingui/core/macro';
import { memo, useEffect } from 'react';
import { type Address, isHex, toHex, type WalletClient } from 'viem';
import { getWalletClient } from 'wagmi/actions';

import {
    handleDmGetProfileRelation,
    handleDmOpenPreviewMedia,
    handleDmRefreshLensSession,
    handleDmRequestTip,
    handleDmToggleFollow,
    handleDmToggleMute,
} from '#/components/dmBridgeHandlers.js';
import { handleIsTwitterLoggedIn, handleRepostTwitter } from '#/components/hotpotBridgeHandlers.js';
import { toDisplayPerpsMarketName } from '#/components/Perps/marketSelection.js';
import { queryClient } from '#/configs/queryClient.js';
import { loadWagmiClient } from '#/configs/wagmiClientLoader.js';
import { BRIDGE_FRAME_PERMISSIONS, MAX_CAMPAIGN_FOLLOW_ACCOUNTS } from '#/constants/bridgeFrames.js';
import { IS_MOBILE_DEVICE } from '#/constants/browser.js';
import { FIREFLY_WALLET_IFRAME_ID } from '#/constants/fireflyWallet.js';
import { openAndWaitForCloseComposeModal } from '#/controllers/openComposeModal.js';
import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import { openDownloadMobileAppModal } from '#/controllers/openDownloadMobileAppModal.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { applyComposeMentions } from '#/helpers/applyComposeMentions.js';
import { confettiWithRealistic } from '#/helpers/confetti.js';
import { enqueueChatTurnNotification } from '#/helpers/enqueueChatTurnNotification.js';
import { enqueueLinkInfoMessage, enqueueLinkSuccessMessage } from '#/helpers/enqueueLinkMessage.js';
import {
    enqueueErrorMessage,
    enqueueInfoMessage,
    enqueueSuccessMessage,
    enqueueWarningMessage,
} from '#/helpers/enqueueMessage.js';
import { fetchImageAsMediaObject } from '#/helpers/fetchImageAsMediaObject.js';
import { getCurrentPostImageLimits } from '#/helpers/getCurrentPostImageLimits.js';
import { getProfileState } from '#/helpers/getProfileState.js';
import { isComposeImageUrl } from '#/helpers/isComposeImageUrl.js';
import { isSocialSource } from '#/helpers/isSource.js';
import type { PolymarketShareImageParams } from '#/helpers/polymarketShareImage.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { markSiteLocaleChanged } from '#/helpers/siteLocaleChange.js';
import { transformComposeTextToChars } from '#/helpers/transformComposeTextToChars.js';
import { waitForAuthorization } from '#/helpers/waitForPrivyAuthorization.js';
import { useRefreshCardsOnWalletEvents } from '#/hooks/cards/useRefreshCardsOnWalletEvents.js';
import { CHAT_SESSIONS_QUERY_KEY, flattenChatSessionsPages } from '#/hooks/useChatSessions.js';
import { useWalletTelemetrySubscriber } from '#/hooks/useWalletTelemetrySubscriber.js';
import { logger } from '#/libs/Logger.js';
import { mergeMetrics } from '#/services/metrics.js';
import { verifyAndGetPassword } from '#/services/verifyAndGetPassword.js';
import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';
import { useGlobalState } from '#/store/useGlobalStore.js';
import { useNavigatorState } from '#/store/useNavigatorStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';
import { applyWalletBusy, clearWalletStandbyHolds } from '#/store/walletStandbyHold.js';

interface FollowAccountsData {
    accounts: Array<{ source: SocialSource; handle: string; profileId: string }>;
}

// The wagmi config (chains + AppKit adapter + Privy connector) is imported on
// demand inside the wallet RPC handlers so it stays out of the iframe-bridge
// chunk, which mounts on every page.
async function resolveHostEvmConnector(walletAddress?: string) {
    if (!walletAddress) return undefined;

    const { wagmiConfig } = await loadWagmiClient();
    for (const connector of wagmiConfig.connectors) {
        const accounts = await connector.getAccounts().catch(() => []);
        if (accounts.some((account) => account.toLowerCase() === walletAddress.toLowerCase())) {
            return connector;
        }
    }

    return undefined;
}

async function handleHostEvmRpc(args: IframeBridgeRequestArguments[IframeBridgeMethod.FIREFLY_WALLET_EVM_RPC]) {
    const connector = await resolveHostEvmConnector(args.walletAddress);
    if (args.walletAddress && !connector) {
        throw new Error('Selected host EVM wallet is not available for signing');
    }

    const { wagmiConfig } = await loadWagmiClient();
    switch (args.method) {
        case 'wallet_switchEthereumChain': {
            if (
                Array.isArray(args.params) &&
                args.params[0] &&
                'chainId' in args.params[0] &&
                isHex(args.params[0].chainId)
            ) {
                const chainId = Number.parseInt(args.params[0].chainId, 16);
                if (!connector?.switchChain)
                    throw new Error('Selected host EVM wallet does not support chain switching');
                await connector.switchChain({ chainId });
            }
            return null;
        }
        case 'eth_chainId': {
            const chainId = connector ? await connector.getChainId() : wagmiConfig.state.chainId;
            return toHex(chainId);
        }
        default: {
            const walletClient = await getWalletClient(wagmiConfig, {
                account: args.walletAddress as Address | undefined,
                connector,
            });
            const { requestOrigin: _requestOrigin, walletAddress: _walletAddress, ...rpcPayload } = args;
            const params = Array.isArray(rpcPayload.params)
                ? rpcPayload.params
                : rpcPayload.params !== undefined
                  ? [rpcPayload.params]
                  : undefined;
            // Method/params come from the wallet iframe at runtime; viem's request overloads are method-specific.
            return walletClient.request({
                method: rpcPayload.method,
                params,
            } as Parameters<WalletClient['request']>[0]) as Promise<EvmRpcResult>;
        }
    }
}

/**
 * Handle ENABLE_SYNC_SESSION request from mystery-box iframe.
 * If passcode is not set, open the password setup modal.
 * If passcode is already set, verify it and merge metrics.
 * Fire-and-forget — the mystery-box backend polls to verify task completion.
 */
async function handleEnableSyncSession() {
    const password = await verifyAndGetPassword({
        requireSetPassword: true,
        skipCheck: true,
        autoUploadMetrics: false,
    });
    if (password) {
        await mergeMetrics(password);
    }
}

/**
 * Handle FOLLOW_ACCOUNTS notification from mystery-box iframe.
 * For each target account, if the user is logged in on that platform, follow the target.
 * Fire-and-forget — the mystery-box backend polls to verify follow status.
 *
 * The list is campaign-page input, so the user confirms it here before anything is followed on
 * their behalf, and it is capped: a page that lists hundreds of accounts gets the first few.
 */
async function handleFollowAccounts({ accounts }: FollowAccountsData) {
    if (!Array.isArray(accounts) || !accounts.length) return;

    const targets = accounts
        .filter((account) => account?.source && account.profileId)
        .slice(0, MAX_CAMPAIGN_FOLLOW_ACCOUNTS);
    if (!targets.length) return;

    const handles = targets.map((account) => (account.handle ? `@${account.handle}` : account.profileId)).join(', ');
    const confirmed = await openAndWaitForCloseConfirmModal({
        title: t`Follow accounts`,
        variant: 'normal',
        content: t`This campaign page asks to follow ${handles} with your signed-in accounts.`,
        contentClass: 'text-main',
    });
    if (!confirmed) return;

    const results = await Promise.allSettled(
        targets.map(async (account) => {
            const { currentProfile } = getProfileState(account.source);
            if (!currentProfile?.profileId) return;

            const provider = resolveSocialMediaProvider(account.source);
            await provider.follow(account.profileId);
        }),
    );

    for (const result of results) {
        if (result.status === 'rejected') {
            console.error('[IframeBridge] Failed to follow account:', result.reason);
        }
    }
}

function blobToDataUrl(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error ?? new Error('Failed to read image blob'));
        reader.readAsDataURL(blob);
    });
}

// Chat turn-complete notifications deferred until the tab is visible again.
const deferredChatSessions = new Set<string>();

function resolveChatSessionTitle(sessionId: string): string {
    const sessions = flattenChatSessionsPages(queryClient.getQueryData(CHAT_SESSIONS_QUERY_KEY));
    return sessions?.find((session) => session.sessionId === sessionId)?.title?.trim() || t`New chat`;
}

/** A raw Hyperliquid market name: `BTC`, or `xyz:TSLA` for a builder-deployed dex. */
const PERPS_COIN_PATTERN = /^(?:[a-z][a-z0-9]*:)?[A-Za-z0-9]{1,32}$/;

function showChatTurnNotification(params: IframeBridgeRequestArguments[IframeBridgeMethod.CHAT_NOTIFICATION]) {
    enqueueChatTurnNotification({
        sessionId: params.sessionId,
        title: params.title?.trim() || resolveChatSessionTitle(params.sessionId),
        body: params.summary,
    });
}

/**
 * The chat iframe reports every finished turn; the host decides whether to
 * surface it. Suppressed when the user is looking at the app, deferred to the
 * next visible moment when the tab is hidden (ChatGPT-style).
 */
function handleChatNotification(params: IframeBridgeRequestArguments[IframeBridgeMethod.CHAT_NOTIFICATION]) {
    if (!params.sessionId || !params.summary) return;
    if (!readChatPreferences().replyNotifications) return;

    if (document.visibilityState === 'visible') {
        if (document.hasFocus()) return;
        showChatTurnNotification(params);
        return;
    }

    if (deferredChatSessions.has(params.sessionId)) return;
    deferredChatSessions.add(params.sessionId);
    const onVisible = () => {
        if (document.visibilityState !== 'visible') return;
        document.removeEventListener('visibilitychange', onVisible);
        deferredChatSessions.delete(params.sessionId);
        showChatTurnNotification(params);
    };
    document.addEventListener('visibilitychange', onVisible);
}

// ENQUEUE_MESSAGE is request-only, so the caller never sees this error; the warning is the only trace.
function requireEnqueueHref(href: string, sender: RequestSender) {
    if (!isHttpUrl(href)) {
        logger.warn('[iframe-bridge] ENQUEUE_MESSAGE refused: href is not an http(s) URL', sender.kind);
        throw new Error('ENQUEUE_MESSAGE: href must be an http(s) URL');
    }
    return href;
}

// A same-origin action link (e.g. chat settings) navigates in this tab instead of opening a new one.
function sameOriginNavigate(href: string, router: ReturnType<typeof useRouter>) {
    const url = new URL(href);
    if (url.origin !== window.location.origin) return undefined;
    return () => router.push(`${url.pathname}${url.search}${url.hash}`);
}

const createAllEvents = (router: ReturnType<typeof useRouter>) => {
    const allEvents: {
        [K in IframeBridgeMethod]: (
            params: IframeBridgeRequestArguments[K],
            sender: RequestSender,
        ) => Promise<IframeBridgeResponseResult[K]>;
    } = {
        [IframeBridgeMethod.LOGIN]: async (params: IframeBridgeRequestArguments[IframeBridgeMethod.LOGIN]) => {
            openLoginModalWithGuard(
                {
                    // Iframes send a free-form string; a non-social one gets the generic login flow
                    source: isSocialSource(params.source as Source) ? (params.source as SocialSource) : undefined,
                },
                params.forceOpen,
            );
        },
        [IframeBridgeMethod.COMPOSE]: async (
            params: IframeBridgeRequestArguments[IframeBridgeMethod.COMPOSE],
            sender,
        ) => {
            // Campaigns (e.g. wrapped-2026) may send cross-at profiles; otherwise only official handles bind.
            const chars = params.mentions?.length
                ? applyComposeMentions(params.text, params.mentions)
                : transformComposeTextToChars(params.text);
            const composeType = params.type ?? 'compose';
            const isTweetTarget = (composeType === 'quote' || composeType === 'reply') && !!params.tweetId;
            // A tweet target posts to X only, so it gets the X cap; generic compose keeps the shared 4.
            const maxImageCount = isTweetTarget ? getCurrentPostImageLimits(composeType, [Source.Twitter]) : 4;
            const imageUrls = params.imageUrls?.slice(0, maxImageCount);
            if (imageUrls?.some((url) => !isComposeImageUrl(url))) {
                logger.warn('[iframe-bridge] COMPOSE refused: imageUrls has an unsupported URL', sender.kind);
                throw new Error('COMPOSE: imageUrls must be http(s) URLs or base64 image data URLs');
            }
            const images = imageUrls?.length
                ? await Promise.all(imageUrls.map((url) => fetchImageAsMediaObject(url)))
                : undefined;

            if (isTweetTarget && params.tweetId) {
                if (!getProfileState(Source.Twitter).currentProfile) {
                    openLoginModalWithGuard({ source: Source.Twitter });
                    return undefined;
                }

                try {
                    const provider = resolveSocialMediaProvider(Source.Twitter);
                    const post = await provider.getPostById(params.tweetId);
                    const result = await openAndWaitForCloseComposeModal({
                        type: composeType,
                        chars,
                        images,
                        post,
                        source: Source.Twitter,
                    });
                    if (result) return result.post?.postId;
                    return undefined;
                } catch (error) {
                    logger.error('[iframe-bridge] COMPOSE quote/reply failed to load tweet', params.tweetId, error);
                    enqueueErrorMessage(t`Failed to open the X post. Please try again.`);
                    return undefined;
                }
            }

            const result = await openAndWaitForCloseComposeModal({ type: 'compose', chars, images });
            if (result) return result.post?.postId;
            return undefined;
        },
        [IframeBridgeMethod.REPOST_TWITTER]: handleRepostTwitter,
        [IframeBridgeMethod.IS_TWITTER_LOGGED_IN]: handleIsTwitterLoggedIn,
        [IframeBridgeMethod.CHANGE_LANGUAGE]: async () => {
            // The campaign already wrote the locale cookie. ActivityIframeModal refreshes the site on
            // close: doing it now would reload the campaign.
            markSiteLocaleChanged();
        },
        [IframeBridgeMethod.FOLLOW_TWITTER]: async (
            params: IframeBridgeRequestArguments[IframeBridgeMethod.FOLLOW_TWITTER],
        ) => {
            if (!getProfileState(Source.Twitter).currentProfile) {
                openLoginModalWithGuard({ source: Source.Twitter });
                return null;
            }
            const handle = params.handle.replace(/^@/, '').trim();
            if (!handle) {
                throw new Error('Missing Twitter handle');
            }

            // Same confirmation gate as FOLLOW_ACCOUNTS: campaign pages must not silently follow.
            const confirmed = await openAndWaitForCloseConfirmModal({
                title: t`Follow on X`,
                variant: 'normal',
                content: t`This page asks to follow @${handle} on X with your signed-in account.`,
                contentClass: 'text-main',
            });
            if (!confirmed) return null;

            try {
                const provider = resolveSocialMediaProvider(Source.Twitter);
                const profile = await provider.getProfileByHandle(handle);
                await provider.follow(profile.profileId);
                return { followed: true as const };
            } catch (error) {
                logger.error('[iframe-bridge] FOLLOW_TWITTER failed', handle, error);
                enqueueErrorMessage(t`Failed to follow @${handle} on X.`);
                throw error instanceof Error ? error : new Error(`Failed to follow @${handle}`);
            }
        },
        [IframeBridgeMethod.ENQUEUE_MESSAGE]: async (
            params: IframeBridgeRequestArguments[IframeBridgeMethod.ENQUEUE_MESSAGE],
            sender,
        ) => {
            switch (params.type) {
                case 'success':
                    if (params.href) {
                        enqueueLinkSuccessMessage(params.message, {
                            duration: params.duration,
                            href: requireEnqueueHref(params.href, sender),
                            description: params.description,
                            actionLabel: params.actionLabel,
                            onOpen: sameOriginNavigate(params.href, router),
                        });
                    } else {
                        enqueueSuccessMessage(params.message, { duration: params.duration });
                    }
                    break;
                case 'error':
                    // `detail` is the technical text behind the message (a stack, an upstream
                    // body); the error snackbar shows it under "description" and offers to report.
                    enqueueErrorMessage(params.message, { duration: params.duration, description: params.detail });
                    break;
                case 'info':
                    if (params.href) {
                        enqueueLinkInfoMessage(params.message, {
                            duration: params.duration,
                            href: requireEnqueueHref(params.href, sender),
                            description: params.description,
                            actionLabel: params.actionLabel,
                            onOpen: sameOriginNavigate(params.href, router),
                        });
                    } else {
                        enqueueInfoMessage(params.message, { duration: params.duration });
                    }
                    break;
                case 'warning':
                    enqueueWarningMessage(params.message, { duration: params.duration });
                    break;
                default:
                    safeUnreachable(params.type);
                    break;
            }
        },
        [IframeBridgeMethod.DOWNLOAD_APP]: async (
            params: IframeBridgeRequestArguments[IframeBridgeMethod.DOWNLOAD_APP],
        ) => {
            IS_MOBILE_DEVICE
                ? (window.location.href = 'https://5euxu.app.link/PHvNiyVemIb')
                : openDownloadMobileAppModal();
        },
        [IframeBridgeMethod.FIREFLY_WALLET_NAVIGATE]: async (
            params: IframeBridgeRequestArguments[IframeBridgeMethod.FIREFLY_WALLET_NAVIGATE],
        ) => {
            // Open wallet panel and forward navigation to wallet iframe
            // (same pattern as useOpenFireflyWallet hook)
            useGlobalState.getState().updateFireflyWalletIsOpen(true);
            // The wallet iframe may just have mounted; forwarding before its bridge is
            // authorized drops the navigation (this method is fire-and-forget).
            if (params.waitForAuthorization && !useFireflyWalletStore.getState().isAuthorized) {
                await waitForAuthorization();
            }
            iframeBridgeProvider.request(
                IframeBridgeMethod.NAVIGATE,
                {
                    path: params.path,
                    replace: params.replace,
                },
                { targetIframeId: FIREFLY_WALLET_IFRAME_ID },
            );
        },
        [IframeBridgeMethod.FIREFLY_WALLET_OPEN]: async () => {
            useGlobalState.getState().updateFireflyWalletIsOpen(true);
        },
        [IframeBridgeMethod.FIREFLY_WALLET_CLOSE]: async () => {
            useGlobalState.getState().updateFireflyWalletIsOpen(false);
        },
        [IframeBridgeMethod.FIREFLY_WALLET_EVM_RPC]: async (args) => {
            return handleHostEvmRpc(args);
        },
        [IframeBridgeMethod.FIREFLY_WALLET_SOLANA_RPC]: () => {
            throw new NotImplementedError();
        },
        [IframeBridgeMethod.FIREFLY_WALLET_AUTHORIZED]: async () => {
            useFireflyWalletStore.getState().setIsAuthorized(true);
            // A fresh iframe: the holds a previous instance left behind must not block its standby reload.
            clearWalletStandbyHolds();
            // This notification is retried by the iframe, so the bridge response should not wait
            // on connector recovery work that can be slower than the message round trip.
            void import('#/helpers/reconnectPrivyWallet.js')
                .then(({ reconnectPrivyWallet }) => reconnectPrivyWallet())
                .catch((error) => logger.error('[iframe bridge] failed to reconnect the privy wallet:', error));
        },
        [IframeBridgeMethod.NAVIGATE]: async (params: IframeBridgeRequestArguments[IframeBridgeMethod.NAVIGATE]) => {
            if (params.external) {
                if (!isHttpUrl(params.path)) throw new Error('NAVIGATE: an external path must be an http(s) URL');
                window.open(params.path, '_blank', 'noopener');
            } else if (!isSameOriginPath(params.path)) {
                throw new Error('NAVIGATE: path must be a same-origin path');
            } else if (params.replace) {
                router.replace(params.path);
            } else {
                router.push(params.path);
            }
            return Promise.resolve(undefined) as Promise<IframeBridgeResponseResult[IframeBridgeMethod.NAVIGATE]>;
        },
        [IframeBridgeMethod.OPEN_SIDEBAR]: async () => {
            useNavigatorState.getState().updateSidebarOpen(true);
        },
        [IframeBridgeMethod.FIREFLY_WALLET_VISIBILITY]: async () => {
            throw new NotImplementedError();
        },
        [IframeBridgeMethod.FIREFLY_WALLET_SKIP_WALLET_AUTH]: async () => {
            throw new NotImplementedError();
        },
        [IframeBridgeMethod.FIREFLY_WALLET_SIGN_MESSAGE]: async () => {
            throw new NotImplementedError();
        },
        [IframeBridgeMethod.FIREFLY_WALLET_ADD_SESSION_SIGNER]: async () => {
            throw new NotImplementedError();
        },
        [IframeBridgeMethod.FIREFLY_WALLET_NOTIFY]: async (
            params: IframeBridgeRequestArguments[IframeBridgeMethod.FIREFLY_WALLET_NOTIFY],
            sender,
        ) => {
            // Handle mystery-box FOLLOW_ACCOUNTS request
            if (params.type === 'FOLLOW_ACCOUNTS') {
                if (sender.kind !== 'activity') throw new Error('FOLLOW_ACCOUNTS is for campaign pages only');
                await handleFollowAccounts(params.data as FollowAccountsData);
                return;
            }
            // Default: forward to wallet event pub/sub system. Subscribers treat these as the
            // wallet's own word (perps mutation status, telemetry), so only the wallet may send them.
            if (sender.kind !== 'wallet') throw new Error(`Wallet event ${params.type} is for the wallet frame only`);
            if (params.type === WALLET_BUSY_EVENT) {
                applyWalletBusy(params.data as WalletBusyData);
                return;
            }
            useGlobalState.getState().publishWalletEvent(params.type, params.data);
        },
        [IframeBridgeMethod.FIREFLY_WALLET_EXECUTE_PERPS_MODIFY_ORDER]: async () => {
            throw new NotImplementedError();
        },
        [IframeBridgeMethod.FIREFLY_WALLET_REFRESH]: async () => {
            throw new NotImplementedError();
        },
        // The /dm-iframe RPCs. Implemented in their own module so this one keeps its wallet-only
        // import graph; see components/dmBridgeHandlers.ts.
        [IframeBridgeMethod.DM_REFRESH_LENS_SESSION]: handleDmRefreshLensSession,
        [IframeBridgeMethod.DM_REQUEST_TIP]: handleDmRequestTip,
        [IframeBridgeMethod.DM_OPEN_PREVIEW_MEDIA]: async (params) => {
            handleDmOpenPreviewMedia(params);
        },
        [IframeBridgeMethod.DM_GET_PROFILE_RELATION]: handleDmGetProfileRelation,
        [IframeBridgeMethod.DM_TOGGLE_FOLLOW]: handleDmToggleFollow,
        [IframeBridgeMethod.DM_TOGGLE_MUTE]: handleDmToggleMute,
        [IframeBridgeMethod.MASKO_PLAY_ANIMATION]: async () => {
            throw new NotImplementedError();
        },
        [IframeBridgeMethod.MASKO_SHOW_TEXT]: async () => {
            throw new NotImplementedError();
        },
        [IframeBridgeMethod.ENABLE_SYNC_SESSION]: async () => {
            await handleEnableSyncSession();
        },
        [IframeBridgeMethod.CHAT_NOTIFICATION]: async (
            params: IframeBridgeRequestArguments[IframeBridgeMethod.CHAT_NOTIFICATION],
        ) => {
            handleChatNotification(params);
        },
        [IframeBridgeMethod.CHAT_OPEN_PERPS_ORDER]: async (
            params: IframeBridgeRequestArguments[IframeBridgeMethod.CHAT_OPEN_PERPS_ORDER],
        ) => {
            // The card payload comes from a model reply: accept only a market name and a side.
            if (!PERPS_COIN_PATTERN.test(params.coin) || (params.direction !== 'buy' && params.direction !== 'sell')) {
                throw new Error('CHAT_OPEN_PERPS_ORDER: invalid coin or direction');
            }
            if (!useFireflyProfileStore.getState().currentProfileSession) {
                openLoginModalWithGuard();
                return;
            }
            useGlobalState.getState().updateFireflyWalletIsOpen(true);
            if (!useFireflyWalletStore.getState().isAuthorized) await waitForAuthorization();
            iframeBridgeProvider.request(
                IframeBridgeMethod.NAVIGATE,
                {
                    path: toPerpsWalletPath(
                        {
                            kind: 'place-order',
                            coin: toDisplayPerpsMarketName(params.coin),
                            direction: params.direction,
                            requestId: crypto.randomUUID(),
                        },
                        { openId: crypto.randomUUID() },
                    ),
                },
                { targetIframeId: FIREFLY_WALLET_IFRAME_ID },
            );
        },
        [IframeBridgeMethod.FIREFLY_WALLET_PERPS_ORDER_FORM]: async (params) => {
            useGlobalState.getState().updatePerpsOrderFormIsOpen(params.open);
        },
        [IframeBridgeMethod.FIREFLY_WALLET_CONFETTI]: async () => {
            // Render confetti from the host document so it spans the full viewport;
            // a canvas drawn inside the wallet iframe is clipped to the iframe's box.
            confettiWithRealistic();
        },
        [IframeBridgeMethod.FIREFLY_WALLET_GENERATE_SHARE_IMAGE]: async (params) => {
            // The host resolves the sports context, asks the server to render the share image, and
            // hands the wallet iframe back a PNG data URL.
            const bridgeParams = params.params;
            let shareParams = bridgeParams as PolymarketShareImageParams;

            // The wallet can't build the sports matchup itself; when it shares a sports position it
            // passes the event slug and the host resolves the sports card context here. Best-effort:
            // an event-detail fetch failure must degrade to the plain event card, not fail the whole
            // share image (the slug is sent for every position, sports or not).
            if (bridgeParams.type === 'position' && bridgeParams.eventSlug && !bridgeParams.sport) {
                try {
                    const { resolveShareSportInfo } =
                        await import('#/components/Prediction/getPolymarketSharePayload.js');
                    const sport = await resolveShareSportInfo({
                        eventSlug: bridgeParams.eventSlug,
                        outcomeIndex: undefined,
                        outcome: bridgeParams.outcome,
                        title: bridgeParams.title,
                    });
                    if (sport) shareParams = { ...shareParams, sport } as PolymarketShareImageParams;
                } catch {
                    // fall through to the plain event card
                }
            }

            const { fetchPolymarketShareImage } = await import('#/services/fetchPolymarketShareImage.js');
            const blob = await fetchPolymarketShareImage(shareParams);
            return { dataUrl: await blobToDataUrl(blob) };
        },
        [IframeBridgeMethod.FIREFLY_WALLET_REQUEST_PIN_CODE_HASH]: async () => {
            // Wallet-only: the host asks the wallet for the PIN hash, never the other way round.
            throw new NotImplementedError();
        },
        [IframeBridgeMethod.FIREFLY_WALLET_READ_CLIPBOARD]: async (_, sender) => {
            // Chrome never prompts for an iframe-initiated clipboard read, so the wallet asks
            // here, where readText() surfaces the normal permission prompt (FW-8248).
            if (sender.kind !== 'wallet') throw new Error('READ_CLIPBOARD is for the wallet frame only');

            try {
                return { text: await navigator.clipboard.readText() };
            } catch {
                // Denied or unavailable: answer with null instead of rejecting, so the
                // wallet can show its own message rather than a bridge error.
                return { text: null };
            }
        },
    };
    return allEvents;
};

export const IframeBridge = memo(function IframeBridge() {
    const router = useRouter();

    useWalletTelemetrySubscriber();
    // App-level, so a Cards deposit/withdraw/transfer refreshes the Cash even when no Cards page is mounted.
    useRefreshCardsOnWalletEvents();

    useEffect(() => {
        const allEvents = createAllEvents(router);
        const cleanup = iframeBridgeProvider.onRequest(
            <T extends IframeBridgeMethod>(
                method: T,
                params: IframeBridgeRequestArguments[T],
                sender: RequestSender,
            ): Promise<IframeBridgeResponseResult[T]> => {
                return allEvents[method](params, sender);
            },
            { permissions: BRIDGE_FRAME_PERMISSIONS },
        );
        return cleanup;
    }, [router]);

    return null;
});
