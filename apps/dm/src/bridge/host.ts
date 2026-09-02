import { AttachmentType, Source } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/dm';
import {
    type DmPreviewMediaItem,
    type DmTipIneligible,
    type DmTipIneligibleReason,
    type DmTipResult,
    IframeBridgeMethod,
    iframeBridgeProvider,
    isDmTipIneligible,
} from '@dimensiondev/iframe-bridge';
import { getDetailedErrorMessage } from '@dimensiondev/utils/getDetailedErrorMessage';

import { logger } from '#/lib/logger.js';

/**
 * Every call this app makes into its host page. Components never touch the bridge directly, so
 * the set of things DM asks of firefly.social stays enumerable in one file — and so the app keeps
 * working (degraded, never broken) when it is opened standalone rather than inside `/dm-iframe`.
 */

/** True while this document runs inside the host's `/dm-iframe` frame. */
function isEmbedded() {
    if (typeof window === 'undefined') return false;

    try {
        return window.parent !== window;
    } catch {
        // A cross-origin parent throws on access; that still means we are framed.
        return true;
    }
}

function resolveHostUrl(path: string) {
    return new URL(path, envs.external.NEXT_PUBLIC_SITE_URL).href;
}

/** Path of a Lens profile page on firefly.social. Mirrors apps/web's `getProfileUrl`. */
export function resolveProfilePath(handle: string) {
    if (!handle) return '';
    return `/profile/lens/${encodeURIComponent(handle)}`;
}

/**
 * The host route `href` points at, or null when it leads off firefly.social.
 *
 * This app is served through the host's same-origin `/dm-iframe` rewrite, so a firefly.social link
 * looks local: following it would load the entire site *inside* this iframe. Callers use the
 * returned path with {@link navigate} to reach the top window instead.
 */
export function resolveHostPath(href: string): string | null {
    let url: URL;
    try {
        url = new URL(href, window.location.href);
    } catch {
        return null;
    }

    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    if (url.host !== window.location.host) return null;
    return `${url.pathname}${url.search}${url.hash}`;
}

/** Sends the host to `path` (a firefly.social route). Falls back to a new tab when standalone. */
export function navigate(path: string, options?: { replace?: boolean }) {
    if (!path) return;

    if (!isEmbedded()) {
        window.open(resolveHostUrl(path), '_blank', 'noopener,noreferrer');
        return;
    }

    void iframeBridgeProvider
        .request(IframeBridgeMethod.NAVIGATE, { path, replace: options?.replace })
        .catch((error: unknown) => logger.error('Failed to navigate the host.', error));
}

type ToastType = 'success' | 'error' | 'info' | 'warning';

/**
 * Shows a snackbar in the host. Standalone builds only log — DM renders no toast surface itself.
 *
 * `detail` carries the technical text (a stack, an upstream body) the host's error snackbar can
 * expand and report; the localized `message` is what the user reads.
 */
export function enqueueMessage(type: ToastType, message: string, detail?: string) {
    if (!isEmbedded()) {
        logger.warn(`Toast (${type}) with no host to show it: ${message}`, detail);
        return;
    }

    void iframeBridgeProvider
        .request(IframeBridgeMethod.ENQUEUE_MESSAGE, { type, message, detail })
        .catch((error: unknown) => logger.error('Failed to enqueue a host message.', error));
}

export function enqueueErrorMessage(message: string, detail?: string) {
    enqueueMessage('error', message, detail);
}

export function enqueueInfoMessage(message: string) {
    enqueueMessage('info', message);
}

/**
 * Reports a failed operation: the thrown error's own message when it carries one (an Orb API
 * rejection usually explains itself better than a generic line), otherwise `fallback`. The
 * detailed error (stack, or the upstream body an OrbChatError carries) rides along as `detail` so
 * the host can offer the same report affordance apps/web's own error snackbar does.
 */
export function enqueueMessageFromError(error: unknown, fallback: string) {
    logger.error(fallback, error);
    const message = error instanceof Error && error.message ? error.message : '';
    enqueueMessage('error', message || fallback, getDetailedErrorMessage(error));
}

/** Asks the host to open its login modal. Used when the Orb API rejects the stored Lens token. */
export function requestLogin() {
    if (!isEmbedded()) {
        window.open(resolveHostUrl('/'), '_blank', 'noopener,noreferrer');
        return;
    }

    void iframeBridgeProvider
        .request(IframeBridgeMethod.LOGIN, { source: Source.Lens })
        .catch((error: unknown) => logger.error('Failed to ask the host for a login.', error));
}

export interface DmPreviewMediaOptions {
    index: number;
    medias: Array<{
        type: 'image' | 'video';
        url: string;
        coverUrl?: string;
        width?: number;
        height?: number;
    }>;
}

/** Opens the host's full-screen media preview. Fire-and-forget: the host owns the modal lifecycle. */
export function openPreviewMedia({ index, medias }: DmPreviewMediaOptions) {
    if (!isEmbedded()) return;

    const items: DmPreviewMediaItem[] = medias.map((media) => ({
        type: media.type === 'video' ? AttachmentType.Video : AttachmentType.Image,
        uri: media.url,
        coverUri: media.coverUrl,
        width: media.width,
        height: media.height,
    }));

    void iframeBridgeProvider
        .request(IframeBridgeMethod.DM_OPEN_PREVIEW_MEDIA, { index, source: Source.Lens, medias: items })
        .catch((error: unknown) => logger.error('Failed to open the host media preview.', error));
}

/**
 * How long a tip request may stay open. Unlike every other bridge call, this one waits on a person
 * working through a modal and approving a wallet transaction; the bridge's three-minute default
 * would abandon a tip that then settles on-chain, leaving the payment made and no message posted.
 */
const TIP_REQUEST_TIMEOUT_MS = 30 * 60 * 1000;

/**
 * Opens the host's TipsModal for `identity` and resolves with the confirmed tip, a
 * {@link DmTipIneligible} marker when the host refuses to offer one at all, or null when the user
 * dismissed the modal. The host — not this app — owns eligibility, wallets and chains.
 *
 * Standalone (unframed) counts as ineligible rather than dismissed: there is no host to tip through.
 */
export async function requestTip(
    identity: { source: string; id: string },
    handle: string | null,
): Promise<DmTipResult | DmTipIneligible | null> {
    if (!isEmbedded()) return { ineligible: true, reason: 'tips-disabled' };

    try {
        return await iframeBridgeProvider.request(
            IframeBridgeMethod.DM_REQUEST_TIP,
            { identity, handle },
            { timeoutMs: TIP_REQUEST_TIMEOUT_MS },
        );
    } catch (error) {
        logger.error('The host could not complete the tip.', error);
        throw error;
    }
}

export { isDmTipIneligible };
export type { DmTipIneligible, DmTipIneligibleReason, DmTipResult };

/**
 * Asks the host to renew the Lens session for `account` and write it back to the shared
 * `lens-state` storage, then returns the fresh token. Refreshing needs the Lens SDK and Privy,
 * which stay in the host bundle; the normal read path is a same-origin localStorage read.
 */
export async function refreshLensSession(account: string): Promise<string | null> {
    if (!isEmbedded()) {
        logger.warn('Cannot refresh the Lens session outside the host frame.');
        return null;
    }

    try {
        const result = await iframeBridgeProvider.request(IframeBridgeMethod.DM_REFRESH_LENS_SESSION, { account });
        return result?.token ?? null;
    } catch (error) {
        logger.error('The host could not refresh the Lens session.', error);
        return null;
    }
}
