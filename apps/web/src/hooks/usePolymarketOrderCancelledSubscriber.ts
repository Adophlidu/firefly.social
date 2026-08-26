'use client';

import { Source } from '@dimensiondev/enums';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useGlobalState } from '#/store/useGlobalStore.js';

// The wallet iframe sends POLYMARKET_ORDER_CANCELLED (through FIREFLY_WALLET_NOTIFY) after a
// Polymarket open-order cancel succeeds — from either the inline row trigger or the deep-link
// auto-opened confirmation. Refresh the web open-orders queries so the cancelled order
// disappears without a manual reload.
export function usePolymarketOrderCancelledSubscriber() {
    const queryClient = useQueryClient();
    const subscribeToWalletEvents = useGlobalState((state) => state.subscribeToWalletEvents);

    useEffect(() => {
        const unsubscribe = subscribeToWalletEvents('POLYMARKET_ORDER_CANCELLED', () => {
            // Prefix match covers both the account-tab query and the standalone
            // PredictionOpenOrders query ([Source.Prediction, 'open-orders', ...]).
            void queryClient.invalidateQueries({ queryKey: [Source.Prediction, 'open-orders'] });
        });
        return unsubscribe;
    }, [queryClient, subscribeToWalletEvents]);
}
