import type { GetChannelsParams } from '@dimensiondev/orb-chat';
import { useMemo, useSyncExternalStore } from 'react';

import { type DmLensIdentity, LENS_STORAGE_KEY, readLensIdentityFromStorage } from '#/lib/lensSession.js';

/**
 * React-query keys for every DM query, namespaced by account so switching Lens accounts starts
 * from a clean cache instead of showing the previous account's conversations. Mirrors apps/web's
 * `dmKeys` exactly so both surfaces stay comparable while the migration is in flight.
 */
export const dmKeys = {
    root: (account: string) => ['dm', account.toLowerCase()] as const,
    channelsRoot: (account: string) => [...dmKeys.root(account), 'channels'] as const,
    channels: (account: string, filter: GetChannelsParams, view: 'inbox' | 'requests' = 'inbox') =>
        [...dmKeys.channelsRoot(account), view, filter] as const,
    messages: (account: string, channelId: string) => [...dmKeys.root(account), 'messages', channelId] as const,
    lastMessage: (account: string, channelId: string) => [...dmKeys.root(account), 'last-message', channelId] as const,
    lastMessageVersion: (account: string, channelId: string, lastMessageAt: string | null) =>
        [...dmKeys.lastMessage(account, channelId), lastMessageAt] as const,
    targetChannel: (account: string, targetAccount: string) =>
        [...dmKeys.root(account), 'target-channel', targetAccount.trim().toLowerCase()] as const,
    counters: (account: string) => [...dmKeys.root(account), 'counters'] as const,
    interactiveAction: (account: string, id: string) => [...dmKeys.root(account), 'interactive-action', id] as const,
    search: (account: string, query: string) => [...dmKeys.root(account), 'search', query] as const,
};

/**
 * Snapshot of the persisted `lens-state` entry, cached so `useSyncExternalStore` sees a stable
 * reference between storage writes (it compares snapshots by identity and would otherwise loop).
 */
let cachedRaw: string | null = null;
let cachedIdentity: DmLensIdentity | null = null;
let hasCachedIdentity = false;

function getIdentitySnapshot(): DmLensIdentity | null {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(LENS_STORAGE_KEY);
    if (hasCachedIdentity && raw === cachedRaw) return cachedIdentity;

    cachedRaw = raw;
    cachedIdentity = readLensIdentityFromStorage();
    hasCachedIdentity = true;
    return cachedIdentity;
}

function getServerIdentitySnapshot(): DmLensIdentity | null {
    return null;
}

function subscribeToIdentity(onStoreChange: () => void) {
    // The host tab writes `lens-state`; a `storage` event reaches this frame because the iframe is
    // served same-origin through the /dm-iframe rewrite. `focus` is the belt-and-braces path for a
    // sign-in that completed while this document was hidden.
    window.addEventListener('storage', onStoreChange);
    window.addEventListener('focus', onStoreChange);
    return () => {
        window.removeEventListener('storage', onStoreChange);
        window.removeEventListener('focus', onStoreChange);
    };
}

/** The signed-in Lens identity, or null when signed out. Re-renders when the host signs in or out. */
export function useActiveDmIdentity(): DmLensIdentity | null {
    return useSyncExternalStore(subscribeToIdentity, getIdentitySnapshot, getServerIdentitySnapshot);
}

/**
 * DM authenticates with the global Lens session token, so a signed-in Lens account is already
 * authenticated — there is no separate Orb sign-in step. Consumers that gate on authentication
 * derive from the active Lens identity in one place.
 */
export function useAuthenticatedDmAccount() {
    const identity = useActiveDmIdentity();
    const account = identity?.account;

    return useMemo(() => ({ identity, account, authenticatedAccount: account }), [account, identity]);
}
