import { createOrbChatClient } from '@dimensiondev/orb-chat';

import { refreshLensSession, requestLogin } from '#/bridge/host.js';
import { readLensTokenForAccount } from '#/lib/lensSession.js';
import { logger } from '#/lib/logger.js';

/**
 * DM's Orb client: the shared implementation from `@dimensiondev/orb-chat` wired to this app's
 * idea of "which token, and how is it renewed".
 *
 * - Reading is a same-origin localStorage read of the very `lens-state` entry apps/web maintains,
 *   which the Lens SDK keeps current — no bridge round-trip on the hot path.
 * - Renewing needs the Lens SDK and Privy, so it is delegated to the host over the bridge rather
 *   than pulling both into this bundle.
 * - When neither yields a token, the host is asked to sign the user in again.
 */
const orbChatClient = createOrbChatClient({
    getToken: (account) => readLensTokenForAccount(account),
    refreshToken: (account) => refreshLensSession(account),
    onAuthError: () => requestLogin(),
    logger,
});

// Only the calls this app makes are re-exported, mirroring apps/web's wiring. createChat /
// getChatChannel / getChatChannelByUser stay behind resolveDmChannel, whose deduplication is what
// keeps two simultaneous "message this profile" clicks from creating two channels.
export const {
    completeInteractiveAction,
    createChatRealtimeSession,
    createDirectTipInteractiveAction,
    getChatChannels,
    getChatMessages,
    getInteractiveAction,
    markMessageAsRead,
    resolveDmChannel,
    searchProfiles,
    sendMessage,
} = orbChatClient;
