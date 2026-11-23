'use client';

import { useNow } from '@dimensiondev/campaign/time/useNow';
import { useQuery } from '@tanstack/react-query';
import type { PropsWithChildren } from 'react';
import { useMemo } from 'react';

import { ACCOUNT_QUERY_KEY } from '#/configs/campaign.js';
import { LOL_EVENT_ENDS_AT, LOL_EVENT_STARTS_AT, LOL_MOCK_ACTIVITY_STATUS } from '#/constants/lolConfig.js';
import { GlobalDataContext } from '#/contexts/GlobalDataContext.js';
import { useAccountQuerySync, useLoginState } from '#/hooks/campaignHooks.js';
import { resetTelemetryAccountId } from '#/providers/telemetry/captureLolEvent.js';
import { fetchLolActivityInfo, normalizeIsoTime, resolveActivityStatus } from '#/services/activity/index.js';
import { fetchDepositRules } from '#/services/points/index.js';
import { fetchPolymarketAccount } from '#/services/polymarket/index.js';

type GlobalDataProviderProps = PropsWithChildren;

/**
 * Provides live global event data:
 * - `activityStatus` / start+end times from `/v1/activity/info`
 *   (unauthenticated, always fetched).
 * - signup deposit bounds from `/v1/lol-worlds/deposit-rules` (400 while the
 *   activity is not open — bounds stay null and the constants apply).
 * - `polymarketAddress` from `/polymarket/v1/polymarket/getAccount`, resolved
 *   only once the user is logged in (gates the private hooks).
 *
 * Until the info request resolves (or if it fails) the status/times fall back
 * to the static constants so the preview still renders.
 */
export function GlobalDataProvider({ children }: GlobalDataProviderProps) {
    const infoQuery = useQuery({
        queryKey: ['lol-worlds', 'activity-info'],
        queryFn: ({ signal }) => fetchLolActivityInfo(signal),
        staleTime: 1000 * 60,
        // The activity row may not be seeded yet (info returns null) — retrying
        // keeps the hero pulsing a skeleton for minutes. Fall back to the
        // static constants instead (see `activityInfoResolved`).
        retry: false,
    });

    const rulesQuery = useQuery({
        queryKey: ['lol-worlds', 'deposit-rules'],
        queryFn: ({ signal }) => fetchDepositRules(signal),
        staleTime: 1000 * 60,
        // 400 while the activity is not open — not worth retrying.
        retry: false,
    });

    // `token` is present only when logged in (the auth client resolves null otherwise).
    const loginState = useLoginState();
    const token = loginState.data;
    useAccountQuerySync(token, resetTelemetryAccountId);

    const accountQuery = useQuery({
        queryKey: [...ACCOUNT_QUERY_KEY, 'polymarket-account'],
        enabled: !!token,
        queryFn: ({ signal }) => fetchPolymarketAccount(signal),
    });

    const info = infoQuery.data ?? null;

    // Tick every second so the status can self-promote at the start/end boundary.
    // `activityStatus` is a primitive string, so the context value keeps a stable
    // reference unless the status actually flips.
    const now = useNow();
    const activityStatus = info ? resolveActivityStatus(info, now) : LOL_MOCK_ACTIVITY_STATUS;
    const depositRules = rulesQuery.data ?? null;

    // True only while the login token → getAccount chain is genuinely in flight;
    // lets the hero CTA render a spinner instead of flashing the wrong state.
    const isAccountResolving =
        !accountQuery.data?.proxyAddress && (loginState.isLoading || (!!token && accountQuery.isLoading));

    const value = useMemo(
        () => ({
            activityStatus,
            activityStartsAt: normalizeIsoTime(info?.start_time) ?? LOL_EVENT_STARTS_AT,
            activityEndsAt: normalizeIsoTime(info?.end_time) ?? LOL_EVENT_ENDS_AT,
            minDepositUsd: depositRules?.minDepositUsd ?? null,
            maxDepositUsd: depositRules?.maxDepositUsd ?? null,
            stepDepositUsd: depositRules?.stepUsd ?? null,
            polymarketAddress: accountQuery.data?.proxyAddress ?? null,
            isActivityLoading: infoQuery.isLoading,
            // `isLoading` turns false once the query settles even on error
            // (`isPending` does not) — then the static fallbacks take over
            // instead of a never-ending skeleton.
            activityInfoResolved: !!info || !infoQuery.isLoading,
            isAccountResolving,
        }),
        [info, activityStatus, depositRules, accountQuery.data, infoQuery.isLoading, isAccountResolving],
    );

    return <GlobalDataContext.Provider value={value}>{children}</GlobalDataContext.Provider>;
}
