'use client';

import { useQuery } from '@tanstack/react-query';

import { queryMyPrivyWallets } from '#/helpers/queryMyPrivyWallets.js';
import { EMPTY_PRIVY_WALLETS } from '#/helpers/resolvePrivyWallets.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';

/** The signed-in account's Firefly (Privy embedded) wallets; empty while signed out or loading. */
export function usePrivyWallets() {
    const isLogin = useIsLoginFirefly();
    const { data, ...query } = useQuery({
        ...queryMyPrivyWallets,
        enabled: isLogin,
    });
    return {
        ...query,
        wallets: isLogin ? (data ?? EMPTY_PRIVY_WALLETS) : EMPTY_PRIVY_WALLETS,
    };
}
