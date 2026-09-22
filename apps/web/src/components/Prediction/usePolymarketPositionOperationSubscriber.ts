'use client';

import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { useQueryClient } from '@tanstack/react-query';
import { isObject } from 'lodash-es';
import { useEffect, useRef } from 'react';

import {
    type CancelPoll,
    parseSellPayload,
    type PositionQueryTarget,
    syncSoldPositionToQueries,
} from '#/components/Prediction/positionOperationSync.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

export interface PolymarketPositionOperationSubscriberOptions {
    enabled: boolean;
    /** The proxy address whose positions this surface shows; foreign sells are skipped. */
    proxyAddress: string;
    /** Position caches to update optimistically and poll until the backend converges. */
    targets: readonly PositionQueryTarget[];
    /** Prefix-refetched when the payload carries no sell identity (legacy wallet deploy, buy, claim, settle). */
    fallbackRefetchKeyPrefix: readonly unknown[];
    /** Extra keys refetched once per sell (e.g. the closed-positions list); never optimistically mutated. */
    secondaryRefetchKeys?: ReadonlyArray<readonly unknown[]>;
}

function cancelAllPolls(polls: Map<string, CancelPoll>) {
    for (const cancel of polls.values()) cancel();

    polls.clear();
}

function positionPollKey(params: { conditionId: string; tokenId?: string; outcomeLabel?: string }) {
    return `${params.conditionId}|${params.tokenId ?? params.outcomeLabel ?? ''}`;
}

// The wallet iframe notifies this page after a Polymarket sell with the sold
// position's identity (FW-8150): subtract optimistically while the lagging
// backend indexes the trade, then poll until the cache converges. Older wallet
// deploys send no identity — plain refetch.
export function usePolymarketPositionOperationSubscriber(options: PolymarketPositionOperationSubscriberOptions) {
    const queryClient = useQueryClient();
    const subscribeToWalletEvents = useGlobalState((state) => state.subscribeToWalletEvents);
    // Latest options without re-subscribing on every render (targets are rebuilt inline).
    const optionsRef = useRef(options);
    optionsRef.current = options;
    const activePollsRef = useRef(new Map<string, CancelPoll>());

    const { enabled, proxyAddress } = options;

    useEffect(() => {
        if (!enabled) return;

        // One stable Map for the hook's lifetime; capture it for the cleanup (exhaustive-deps).
        const activePolls = activePollsRef.current;
        const unsubscribe = subscribeToWalletEvents('position-operation', (data) => {
            const {
                proxyAddress: currentProxyAddress,
                targets,
                fallbackRefetchKeyPrefix,
                secondaryRefetchKeys,
            } = optionsRef.current;

            const record = isObject(data) ? (data as Record<string, unknown>) : null;
            if (record?.action === 'buy') {
                // Buys only refetch — pending sell polls keep guarding their own
                // sells (a blanket cancel would let the lagging refetch resurrect
                // just-sold rows again).
                void queryClient.refetchQueries({ queryKey: fallbackRefetchKeyPrefix }).catch(() => {});
                return;
            }

            const payload = parseSellPayload(data);
            if (!payload) {
                // Legacy wallet deploy or claim/settle notification: today's single refetch.
                void queryClient.refetchQueries({ queryKey: fallbackRefetchKeyPrefix }).catch(() => {});
                return;
            }
            // A different wallet's sell never touches this surface's caches; an
            // empty proxyAddress (proxy-less profile) never matches either.
            if (!isSameEthereumAddress(payload.address, currentProxyAddress)) return;

            const pollKey = positionPollKey(payload.matcher);
            // A second sell of the same position supersedes the first poll chain.
            activePolls.get(pollKey)?.();
            activePolls.set(
                pollKey,
                syncSoldPositionToQueries(queryClient, {
                    targets,
                    secondaryRefetchKeys,
                    matcher: payload.matcher,
                    sharesSold: payload.sharesSold,
                    fullSell: payload.fullSell,
                }),
            );
        });

        return () => {
            unsubscribe();
            // Also fires on a proxyAddress change (wallet-filter switch): the old
            // wallet's poll chains must not keep refetching its unobserved query.
            cancelAllPolls(activePolls);
        };
    }, [enabled, proxyAddress, queryClient, subscribeToWalletEvents]);
}
