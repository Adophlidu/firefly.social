'use client';

import { hasAiAccess } from '@dimensiondev/ai-quota/helpers';
import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import { readChatLauncherAccess, writeChatLauncherAccess } from '#/helpers/chatLauncherAccessStorage.js';
import { runWhenIdle } from '#/helpers/runWhenIdle.js';
import { useCurrentFireflyAccountUID } from '#/hooks/useCurrentFireflyAccountUID.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { aiQuotaClient } from '#/providers/firefly/agent/aiQuotaClient.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

interface QuotaOwner {
    /** The account the client's quota snapshot is read for. */
    uid: string | undefined;
    /**
     * `quotaUpdatedAt` of the snapshot left over from the previous account when this one took
     * over; that snapshot is not this account's. `null` for the first account seen on this mount.
     */
    staleUpdatedAt: number | null;
}

/**
 * Whether the dock's persistent Firefly AI launcher may show: chat is enabled, the user is
 * signed in to Firefly and the account has AI access.
 *
 * Cheap on purpose, since it runs on every page: access is first taken from the value remembered
 * for this account (`helpers/chatLauncherAccessStorage.ts`) once the persisted profile store has
 * hydrated, then from any quota snapshot the shared `aiQuotaClient` holds for this account. It
 * never fetches on mount: a soft quota fetch (which honours the client's TTL) waits for the page
 * to go idle, and is forced only when the client still holds another account's quota. Nothing
 * runs for signed-out users or while chat is disabled.
 */
export function useChatLauncherAccess(): boolean {
    const isChatEnabled = envs.external.NEXT_PUBLIC_CHAT === STATUS.Enabled;
    const hydrated = usePersistHydrated(useFireflyProfileStore);
    const isLogin = useIsLoginFirefly();
    const uid = useCurrentFireflyAccountUID();
    const account = isChatEnabled && hydrated && isLogin && uid ? uid : undefined;

    const snapshot = useSyncExternalStore(
        aiQuotaClient.subscribe,
        aiQuotaClient.getSnapshot,
        aiQuotaClient.getSnapshot,
    );

    // The quota client is account-agnostic: after an account switch it may still hold the previous
    // account's quota, which must not count for this one.
    const [owner, setOwner] = useState<QuotaOwner>({ uid: undefined, staleUpdatedAt: null });
    let currentOwner = owner;
    if (account && account !== owner.uid) {
        currentOwner = { uid: account, staleUpdatedAt: owner.uid ? snapshot.quotaUpdatedAt : null };
        setOwner(currentOwner);
    }
    const { staleUpdatedAt } = currentOwner;

    const isOwnQuota =
        !!account &&
        snapshot.quota !== null &&
        snapshot.quotaUpdatedAt !== null &&
        snapshot.quotaUpdatedAt !== staleUpdatedAt;
    const freshAccess = isOwnQuota ? hasAiAccess(snapshot.quota ?? undefined) : undefined;

    // Read once per account; later changes come from `freshAccess`, which takes precedence.
    const rememberedAccess = useMemo(() => (account ? readChatLauncherAccess(account) : undefined), [account]);

    useEffect(() => {
        if (account && freshAccess !== undefined) writeChatLauncherAccess(account, freshAccess);
    }, [account, freshAccess]);

    useEffect(() => {
        if (!account) return;
        return runWhenIdle(() => {
            const force = staleUpdatedAt !== null && aiQuotaClient.getSnapshot().quotaUpdatedAt === staleUpdatedAt;
            // A failure keeps the remembered value; the client cools down before the next soft try.
            aiQuotaClient.getQuota({ force }).catch(() => {});
        });
    }, [account, staleUpdatedAt]);

    return !!account && (freshAccess ?? rememberedAccess ?? false);
}
