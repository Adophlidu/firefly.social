import { SwapAccessPath } from '@dimensiondev/enums';
import { useAppKitAccount } from '@reown/appkit/react';
import { useAtomValue, useSetAtom } from 'jotai';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Address } from 'viem';
import { useConnections } from 'wagmi';

import { resolveSwapContextEvmWallet } from '#/helpers/swap/resolveSwapContextEvmWallet.js';
import { usePrivyWallet } from '#/hooks/usePrivyWallet.js';
import { accessPathAtom } from '#/store/swap/swapState.js';
import {
    clearExpiredCachesAtom,
    getLatestValidWalletCache,
    type WalletAddressCache,
} from '#/store/walletAddressCache.js';

interface CachedWalletAddresses {
    evmAddress: string | null;
    solanaAddress: string | null;
    evmWalletName: string;
    solanaWalletName: string;
    isFromCache: boolean;
    isPrivyReady: boolean;
    isLoading: boolean;
}

// Read cache synchronously on module load (before any React render)
function getInitialCache(): WalletAddressCache | null {
    return getLatestValidWalletCache();
}

const EMBEDDED_WALLET_NAME = 'Embedded';

export function useCachedWalletAddresses(): CachedWalletAddresses {
    const { isPrivyReady, evmAddress, solanaAddress } = usePrivyWallet();

    const clearExpiredCaches = useSetAtom(clearExpiredCachesAtom);

    // Initialize cache from localStorage immediately (synchronously)
    const [initialCache] = useState<WalletAddressCache | null>(getInitialCache);
    const hasCleanedUp = useRef(false);

    // Clean up expired caches once on mount
    useEffect(() => {
        if (hasCleanedUp.current) return;
        hasCleanedUp.current = true;
        clearExpiredCaches();
    }, [clearExpiredCaches]);

    return useMemo(() => {
        // If Privy is ready, use live addresses
        if (isPrivyReady) {
            return {
                evmAddress,
                solanaAddress,
                evmWalletName: EMBEDDED_WALLET_NAME,
                solanaWalletName: EMBEDDED_WALLET_NAME,
                isFromCache: false,
                isPrivyReady: true,
                isLoading: false,
            };
        }

        // Use cached addresses from localStorage (read on mount)
        const evmAddressInCache = initialCache?.evmAddress ?? null;
        const solanaAddressInCache = initialCache?.solanaAddress ?? null;
        const hasCache = evmAddressInCache !== null && solanaAddressInCache !== null;

        return {
            evmAddress: evmAddressInCache,
            solanaAddress: solanaAddressInCache,
            evmWalletName: EMBEDDED_WALLET_NAME,
            solanaWalletName: EMBEDDED_WALLET_NAME,
            isFromCache: hasCache,
            isPrivyReady: false,
            isLoading: !hasCache,
        };
    }, [isPrivyReady, initialCache, evmAddress, solanaAddress]);
}

export function useCachedEvmAddress(): string | null {
    const { evmAddress } = useCachedWalletAddresses();
    return evmAddress;
}

/**
 * Get specifically the embedded (Firefly) wallet addresses.
 * Unlike useCachedWalletAddresses, this always returns the embedded wallet,
 * not the currently "active" wallet which may be an external wallet.
 */
export function useEmbeddedWalletAddresses(): {
    evmAddress: string | null;
    solanaAddress: string | null;
    isPrivyReady: boolean;
    isLoading: boolean;
} {
    const { isPrivyReady, evmAddress, solanaAddress } = usePrivyWallet();

    return {
        evmAddress,
        solanaAddress,
        isPrivyReady,
        isLoading: !isPrivyReady,
    };
}

export function useEmbeddedEvmWalletContext(): {
    address: Address | null;
    isReady: boolean;
    isLoading: boolean;
} {
    const { isPrivyReady, evmAddress } = usePrivyWallet();

    return {
        address: evmAddress as Address | null,
        isReady: isPrivyReady,
        isLoading: !isPrivyReady,
    };
}

/**
 * Swap UI: in-wallet (`accessPath` 2) uses embedded Firefly wallets, not
 * Privy's first-linked external wallet — except the external EVM wallet made
 * active on Connecting Wallets, which swap then pays and signs from (FW-8284).
 */
export function useSwapContextWalletAddresses(): {
    evmAddress: string | null;
    solanaAddress: string | null;
    evmWalletName: string;
    solanaWalletName: string;
    isPrivyReady: boolean;
    isLoading: boolean;
} {
    const accessPath = useAtomValue(accessPathAtom);
    const cached = useCachedWalletAddresses();
    const embedded = useEmbeddedWalletAddresses();
    const activeEvmAccount = useAppKitAccount({ namespace: 'eip155' });
    const connections = useConnections();

    if (accessPath === SwapAccessPath.WalletGUI) {
        const evm = resolveSwapContextEvmWallet({
            activeAppKitEvmAddress: activeEvmAccount.address,
            embedded: {
                evmAddress: embedded.evmAddress,
                isPrivyReady: embedded.isPrivyReady,
                isLoading: embedded.isLoading,
            },
            connections,
        });
        return {
            evmAddress: evm.evmAddress,
            solanaAddress: embedded.solanaAddress,
            evmWalletName: evm.evmWalletName,
            solanaWalletName: 'Embedded',
            isPrivyReady: evm.isPrivyReady,
            isLoading: evm.isLoading,
        };
    }

    return {
        evmAddress: cached.evmAddress,
        solanaAddress: cached.solanaAddress,
        evmWalletName: cached.evmWalletName,
        solanaWalletName: cached.solanaWalletName,
        isPrivyReady: cached.isPrivyReady,
        isLoading: cached.isLoading,
    };
}
