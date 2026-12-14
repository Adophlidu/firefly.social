'use client';

import { CARDS_WALLET_CHANGED_EVENT } from '@dimensiondev/iframe-bridge';
import { useQueryClient } from '@tanstack/react-query';
import { isObject } from 'lodash-es';
import { useEffect } from 'react';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

/** Generic wallet events that can move USDT into or out of the hosted EOA (a send to the deposit address). */
const WALLET_TELEMETRY_EVENT = 'wallet-telemetry';
const TRANSFER_TELEMETRY_EVENTS = new Set<unknown>([
    EventId.FIREFLY_WALLET_SEND_SUCCESS,
    EventId.FIREFLY_WALLET_TRANSACTION_SUBMIT_SUCCESS,
]);

/**
 * The Renaiss account (the wallet may have just created it during a Tokens → Cards deposit) and every
 * hosted EOA's funding, cards, offers and activities; the prefixes of the `CARDS_QUERY_KEYS` factories.
 */
const REFRESHED_KEYS = [
    [...CARDS_QUERY_KEYS.all, 'account'],
    [...CARDS_QUERY_KEYS.all, 'funding'],
    [...CARDS_QUERY_KEYS.all, 'my-cards'],
    [...CARDS_QUERY_KEYS.all, 'offers'],
    [...CARDS_QUERY_KEYS.all, 'activities'],
] as const;

/**
 * Refreshes the Cards balances and lists when the Firefly Wallet reports a deposit, withdrawal or
 * transfer, so Cash and "Insufficient Balance" do not stay stale until the next refetch.
 */
export function useRefreshCardsOnWalletEvents() {
    const queryClient = useQueryClient();
    const subscribeToWalletEvents = useGlobalState((state) => state.subscribeToWalletEvents);

    useEffect(() => {
        if (!FEATURE_FLAGS.cards) return;

        const refresh = () => {
            for (const queryKey of REFRESHED_KEYS) void queryClient.invalidateQueries({ queryKey });
        };

        const unsubscribeCards = subscribeToWalletEvents(CARDS_WALLET_CHANGED_EVENT, refresh);
        const unsubscribeTelemetry = subscribeToWalletEvents(WALLET_TELEMETRY_EVENT, (data) => {
            if (isObject(data) && TRANSFER_TELEMETRY_EVENTS.has((data as { event?: unknown }).event)) refresh();
        });

        return () => {
            unsubscribeCards();
            unsubscribeTelemetry();
        };
    }, [queryClient, subscribeToWalletEvents]);
}
