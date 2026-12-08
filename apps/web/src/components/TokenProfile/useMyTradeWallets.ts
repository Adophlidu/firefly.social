import { EMPTY_LIST } from '@dimensiondev/constants';
import { WalletSource } from '@dimensiondev/enums';
import { useMemo } from 'react';

import { useAllConnections } from '#/hooks/useAllConnections.js';

/**
 * The wallets whose trades count as the viewer's own: every wallet bound to the signed-in Firefly
 * account, whichever one the browser happens to be connected to. Empty while signed out.
 */
export function useMyTradeWallets() {
    const { data, isLoading } = useAllConnections();
    const connected = data?.connected ?? EMPTY_LIST;

    return useMemo(() => {
        // Particle wallets are retired; the wallet settings page leaves them out as well.
        const wallets = connected.filter((wallet) => wallet.source !== WalletSource.Particle);
        return {
            evm: wallets.filter((wallet) => wallet.platform === 'eth').map((wallet) => wallet.address),
            solana: wallets.filter((wallet) => wallet.platform === 'solana').map((wallet) => wallet.address),
            isLoading,
        };
    }, [connected, isLoading]);
}
