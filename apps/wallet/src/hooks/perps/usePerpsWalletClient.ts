import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { useEffect } from 'react';
import { useConnections, useWalletClient, type UseWalletClientReturnType } from 'wagmi';

import { logger } from '#/lib/Logger.js';

/**
 * The embedded Privy wallet's client; Perps signs only with it, never with an external wallet.
 *
 * `useWalletClient` defaults `chainId` to the current connection's chain and rejects a connector on
 * another chain (`ConnectorChainMismatchError`). With an external wallet active on, say, Base, the
 * Privy client would never resolve, so ask for it on the Privy connection's own chain. Hyperliquid
 * actions are EIP-712 signatures that do not depend on the wallet's chain.
 */
export function usePerpsWalletClient(): UseWalletClientReturnType {
    const privyConnection = useConnections().find((connection) => connection.connector.id === PRIVY_CONNECTOR_ID);
    const result = useWalletClient({
        connector: privyConnection?.connector,
        chainId: privyConnection?.chainId,
        query: { enabled: Boolean(privyConnection) },
    });

    useEffect(() => {
        if (result.error) logger.error('[Perps] Failed to resolve the Privy wallet client', result.error);
    }, [result.error]);

    return result;
}
