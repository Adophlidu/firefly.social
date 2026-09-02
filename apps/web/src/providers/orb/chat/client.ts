import { SessionType, Source } from '@dimensiondev/enums';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { createOrbChatClient } from '@dimensiondev/orb-chat';

import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { updateCurrentSessionToStorage } from '#/helpers/updateCurrentSessionToStorage.js';
import { logger } from '#/libs/Logger.js';
import { refreshLensSession } from '#/providers/lens/refreshLensSession.js';
import type { LensSession } from '#/providers/lens/Session.js';

/** Why no Lens session is usable for the requested account — kept apart so telemetry can tell them apart. */
type NoSessionReason = 'signed-out' | 'account-changed';

const NO_SESSION_MESSAGES: Record<NoSessionReason, string> = {
    'signed-out': 'No active Lens session.',
    'account-changed': 'The active Lens account changed.',
};

// DM authenticates with the global Lens session token — the same one the Lens SDK maintains and
// auto-refreshes — instead of a separate Orb sign-in. Read it straight from storage, which the SDK
// keeps current (SessionStorageProvider.setItem writes refreshed tokens back). A session belonging
// to another account counts as no session, so a stale query can't run against the new account.
function resolveActiveLensSession(
    account: string,
): { session: LensSession } | { session: null; reason: NoSessionReason } {
    const session = getSessionFromStorage(SessionType.Lens);
    if (!session) return { session: null, reason: 'signed-out' };
    if (session.address.toLowerCase() !== account.toLowerCase()) return { session: null, reason: 'account-changed' };
    return { session };
}

/**
 * Force a Lens token refresh for `account` and persist it so the rest of the app picks up the new
 * token too. Mirrors createLensSessionClient's retryOnAutoRefreshError recovery path. Resolves null
 * when no usable session exists or the renewal failed — both are reported to telemetry here.
 *
 * Shared with the `DM_REFRESH_LENS_SESSION` iframe-bridge handler: the standalone DM app reads the
 * token straight from the same-origin storage but cannot renew it (the Lens SDK and Privy stay in
 * the host bundle), so it asks the host to run exactly this.
 */
export async function refreshActiveLensSession(account: string): Promise<string | null> {
    const result = resolveActiveLensSession(account);
    if (!result.session) {
        captureException(ExceptionId.RUNTIME_ERROR, new Error(NO_SESSION_MESSAGES[result.reason]), {
            handler: 'orb.refreshActiveLensSession',
            op: result.reason,
        });
        return null;
    }

    try {
        const refreshed = await refreshLensSession(result.session);
        updateCurrentSessionToStorage(Source.Lens, refreshed);
        return refreshed.token;
    } catch (error) {
        captureException(ExceptionId.RUNTIME_ERROR, error, {
            handler: 'orb.refreshActiveLensSession',
            op: 'refresh-failed',
        });
        return null;
    }
}

/**
 * The web app's Orb DM client: the shared implementation from @dimensiondev/orb-chat wired to the
 * Lens session in local storage. Everything Orb-specific lives in the package; this module only
 * answers "which token, and how is it renewed".
 */
const orbChatClient = createOrbChatClient({
    getToken: (account) => {
        const result = resolveActiveLensSession(account);
        return result.session?.token ?? null;
    },
    refreshToken: refreshActiveLensSession,
    logger,
});

// Only the calls the app actually makes are re-exported. createChat / getChatChannel /
// getChatChannelByUser stay behind resolveDmChannel, whose deduplication is what keeps two
// simultaneous "message this profile" clicks from creating two channels.
export const {
    completeInteractiveAction,
    createChatRealtimeSession,
    createDirectTipInteractiveAction,
    getChannelCounters,
    getChatChannels,
    getChatMessages,
    getInteractiveAction,
    markMessageAsRead,
    resolveDmChannel,
    searchProfiles,
    sendMessage,
} = orbChatClient;
