'use client';

import { useNow } from '@dimensiondev/campaign/time/useNow';
import { useQuery } from '@tanstack/react-query';
import type { PropsWithChildren } from 'react';
import { useMemo } from 'react';

import { ACCOUNT_QUERY_KEY } from '#/configs/campaign.js';
import { CS2_FALLBACK_ACTIVITY_STATUS } from '#/constants/cs2Config.js';
import { GlobalDataContext } from '#/contexts/GlobalDataContext.js';
import { useAccountQuerySync, useLoginState } from '#/hooks/campaignHooks.js';
import { CS2_STATE_QUERY_KEY } from '#/hooks/useCampaign.js';
import { resetTelemetryAccountId } from '#/providers/telemetry/captureCs2Event.js';
import { fetchCs2State, resolveActivityStatus } from '#/services/cs2Major/index.js';
import { fetchPolymarketAccount } from '#/services/polymarket/index.js';

/**
 * Provides the campaign state from `/v1/cs2-major/state` (public, personalised
 * when a token is present) and, once logged in, the Polymarket proxy address
 * that keys the reward queries.
 */
export function GlobalDataProvider({ children }: PropsWithChildren) {
    const loginState = useLoginState();
    const token = loginState.data;
    useAccountQuerySync(token, resetTelemetryAccountId);

    const stateQuery = useQuery({
        queryKey: [...CS2_STATE_QUERY_KEY, token ?? null],
        // undefined = the first token read is still in flight.
        enabled: token !== undefined,
        queryFn: ({ signal }) => fetchCs2State(signal),
        // On a login switch keep the public fields, never the previous account's join.
        placeholderData: (previous) =>
            previous && { ...previous, joined: false, qualified: false, checked: false, unmet: [] },
        staleTime: 1000 * 30,
        refetchInterval: 1000 * 60,
        retry: 1,
    });

    const accountQuery = useQuery({
        queryKey: [...ACCOUNT_QUERY_KEY, 'polymarket-account'],
        enabled: !!token,
        queryFn: ({ signal }) => fetchPolymarketAccount(signal),
        retry: false,
    });

    const state = stateQuery.data ?? null;

    // Ticks every second so a live phase flips to ended right at activityEnd.
    const now = useNow();
    const activityStatus = state ? resolveActivityStatus(state, now) : CS2_FALLBACK_ACTIVITY_STATUS;
    // No state yet: the fallback status would flash "Coming Soon" before the real phase.
    const activityStatusLoading = !state && !stateQuery.isError;
    const activityStateResolved = stateQuery.isFetched && !stateQuery.isPlaceholderData;

    const isAccountResolving =
        !accountQuery.data?.proxyAddress && (loginState.isLoading || (!!token && accountQuery.isLoading));

    const value = useMemo(
        () => ({
            activityStatus,
            activityEndsAt: state?.activityEnd ?? null,
            activityStatusLoading,
            activityStateResolved,
            joined: !!state?.joined,
            polymarketAddress: accountQuery.data?.proxyAddress ?? null,
            isAccountResolving,
        }),
        [state, activityStatus, activityStatusLoading, activityStateResolved, accountQuery.data, isAccountResolving],
    );

    return <GlobalDataContext.Provider value={value}>{children}</GlobalDataContext.Provider>;
}
