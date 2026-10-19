'use client';

import { useQuery } from '@tanstack/react-query';

import { useGlobalData } from '#/hooks/useGlobalData.js';
import { fetchPolymarketWalletBalance } from '#/services/polymarket/index.js';

/** Predict-wallet USDC cash balance — signup eligibility + stepper ceiling. */
export function useWalletCashBalance(enabled: boolean) {
    const { polymarketAddress } = useGlobalData();

    return useQuery({
        queryKey: ['lol-worlds', 'wallet-balance', polymarketAddress],
        enabled: enabled && !!polymarketAddress,
        queryFn: ({ signal }) => fetchPolymarketWalletBalance(polymarketAddress as string, signal),
        staleTime: 1000 * 15,
        retry: 1,
    });
}
