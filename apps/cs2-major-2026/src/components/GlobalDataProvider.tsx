'use client';

import { useQuery } from '@tanstack/react-query';
import type { PropsWithChildren } from 'react';
import { useMemo } from 'react';

import { CS2_EVENT_ENDS_AT, CS2_EVENT_STARTS_AT, CS2_FALLBACK_ACTIVITY_STATUS } from '#/constants/cs2Config.js';
import { GlobalDataContext } from '#/contexts/GlobalDataContext.js';
import { ACCOUNT_QUERY_KEY, useAccountQuerySync } from '#/hooks/useAccountQuerySync.js';
import { useLoginState } from '#/hooks/useLogin.js';
import { useNow } from '#/hooks/useNow.js';
import { fetchCampaignActivityInfo, normalizeIsoTime, resolveActivityStatus } from '#/services/activity/index.js';
import { fetchPolymarketAccount } from '#/services/polymarket/index.js';

/**
 * Provides the activity row from `/v1/activity/info` (public) and, once the
 * user is logged in, the Polymarket proxy address that keys every private
 * query. Until the info request resolves the static fallbacks apply.
 */
export function GlobalDataProvider({ children }: PropsWithChildren) {
    const infoQuery = useQuery({
        queryKey: ['cs2-major', 'activity-info'],
        queryFn: ({ signal }) => fetchCampaignActivityInfo(signal),
        staleTime: 1000 * 60,
        // The row may not be seeded yet; fall back to the constants instead of retrying.
        retry: false,
    });

    const loginState = useLoginState();
    const token = loginState.data;
    useAccountQuerySync(token);

    const accountQuery = useQuery({
        queryKey: [...ACCOUNT_QUERY_KEY, 'polymarket-account'],
        enabled: !!token,
        queryFn: ({ signal }) => fetchPolymarketAccount(signal),
        retry: false,
    });

    const info = infoQuery.data ?? null;

    // Ticks every second so the status self-promotes at the start/end boundary.
    const now = useNow();
    const activityStatus = info ? resolveActivityStatus(info, now) : CS2_FALLBACK_ACTIVITY_STATUS;

    const isAccountResolving =
        !accountQuery.data?.proxyAddress && (loginState.isLoading || (!!token && accountQuery.isLoading));

    const value = useMemo(
        () => ({
            activityId: info?.id ?? null,
            activityStatus,
            activityStartsAt: normalizeIsoTime(info?.start_time) ?? CS2_EVENT_STARTS_AT,
            activityEndsAt: normalizeIsoTime(info?.end_time) ?? CS2_EVENT_ENDS_AT,
            polymarketAddress: accountQuery.data?.proxyAddress ?? null,
            activityInfoResolved: !!info || !infoQuery.isLoading,
            isAccountResolving,
        }),
        [info, activityStatus, accountQuery.data, infoQuery.isLoading, isAccountResolving],
    );

    return <GlobalDataContext.Provider value={value}>{children}</GlobalDataContext.Provider>;
}
