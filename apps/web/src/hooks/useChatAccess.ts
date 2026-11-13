'use client';

import { hasAiAccess } from '@dimensiondev/ai-quota/helpers';
import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { useEffect, useSyncExternalStore } from 'react';

import { useCurrentFireflyAccountUID } from '#/hooks/useCurrentFireflyAccountUID.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { aiQuotaClient } from '#/providers/firefly/agent/aiQuotaClient.js';

/** Host → ChatEmbed: tell the iframe to drop its soft TTL after a redeem / force refresh. */
export const AI_QUOTA_INVALIDATE_EVENT = 'firefly-ai-quota-invalidate';

/** Force-refetch after login, a redeem, or a finished AI turn; never patch the balance locally. */
export function invalidateAiQuota() {
    return aiQuotaClient.getQuota({ force: true }).then(() => {
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event(AI_QUOTA_INVALIDATE_EVENT));
        }
    });
}

/** Force-refetch redemption history after a successful redeem. */
export function invalidateAiRedemptions() {
    return aiQuotaClient.getRedemptions({ force: true }).then(() => undefined);
}

/**
 * Soft usage checks reuse the client's TTL cache.
 * `force` bypasses that TTL after a billed turn or redeem.
 */
export function refreshAiQuota(options?: { force?: boolean }) {
    void aiQuotaClient.getQuota({ force: options?.force === true });
}

export function useAiQuota() {
    const isLogin = useIsLoginFirefly();
    const fireflyUID = useCurrentFireflyAccountUID();
    const isChatEnabled = envs.external.NEXT_PUBLIC_CHAT === STATUS.Enabled;
    const enabled = isChatEnabled && isLogin;

    const snapshot = useSyncExternalStore(
        aiQuotaClient.subscribe,
        aiQuotaClient.getSnapshot,
        aiQuotaClient.getSnapshot,
    );

    useEffect(() => {
        if (!enabled) return;
        void aiQuotaClient.getQuota();
    }, [enabled, fireflyUID]);

    return {
        data: snapshot.quota ?? undefined,
        error: snapshot.error ?? undefined,
        // A failed first fetch ends loading; otherwise the gate spins forever.
        isLoading:
            enabled &&
            snapshot.quota === null &&
            (snapshot.isLoading || (snapshot.quotaUpdatedAt === null && snapshot.error === null)),
        isFetching: snapshot.isLoading,
        dataUpdatedAt: snapshot.quotaUpdatedAt ?? 0,
        refetch: () => aiQuotaClient.getQuota({ force: true }),
        isLogin,
    };
}

export function useAiRedemptions() {
    const isLogin = useIsLoginFirefly();
    const fireflyUID = useCurrentFireflyAccountUID();
    const isChatEnabled = envs.external.NEXT_PUBLIC_CHAT === STATUS.Enabled;
    const enabled = isChatEnabled && isLogin;

    const snapshot = useSyncExternalStore(
        aiQuotaClient.subscribe,
        aiQuotaClient.getSnapshot,
        aiQuotaClient.getSnapshot,
    );

    useEffect(() => {
        if (!enabled) return;
        void aiQuotaClient.getRedemptions();
    }, [enabled, fireflyUID]);

    return {
        data: snapshot.redemptions ?? undefined,
        error: snapshot.error ?? undefined,
        isLoading:
            enabled && snapshot.redemptions === null && (snapshot.isLoading || snapshot.redemptionsUpdatedAt === null),
        isFetching: snapshot.isLoading,
        dataUpdatedAt: snapshot.redemptionsUpdatedAt ?? 0,
        refetch: () => aiQuotaClient.getRedemptions({ force: true }),
        isLogin,
    };
}

export function useChatAccess() {
    const { data, error, isLoading, isFetching, isLogin, refetch } = useAiQuota();
    return {
        isLogin,
        hasAccess: hasAiAccess(data),
        isLoading,
        /** Set when the quota could not be loaded at all. */
        error: data ? undefined : error,
        isRetrying: isFetching,
        retry: refetch,
    };
}

export function useHasChatAccess() {
    return useChatAccess().hasAccess;
}
