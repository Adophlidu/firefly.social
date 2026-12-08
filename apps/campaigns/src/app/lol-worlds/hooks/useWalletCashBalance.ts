'use client';

import { useQuery } from '@tanstack/react-query';

import { ACCOUNT_QUERY_KEY, fetchPolymarketWalletBalance } from '#/app/lol-worlds/campaign.js';
import { useGlobalData } from '#/app/lol-worlds/hooks/useGlobalData.js';

/** Predict-wallet USDC cash balance — signup eligibility + stepper ceiling. */
export function useWalletCashBalance(enabled: boolean) {
    const { polymarketAddress } = useGlobalData();

    return useQuery({
        queryKey: [...ACCOUNT_QUERY_KEY, 'wallet-balance', polymarketAddress],
        enabled: enabled && !!polymarketAddress,
        queryFn: ({ signal }) => fetchPolymarketWalletBalance(polymarketAddress as string, signal),
        staleTime: 1000 * 15,
    });
}
