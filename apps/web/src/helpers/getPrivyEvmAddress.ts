import { WalletSource } from '@dimensiondev/enums';

import { queryClient } from '#/configs/queryClient.js';
import { queryMyAllConnections } from '#/helpers/queryMyAllConnections.js';

interface WalletConnection {
    address: string;
    platform: string;
    source: WalletSource;
}

export function resolvePrivyEvmAddress(connections: WalletConnection[]): string | null {
    return (
        connections.find((connection) => connection.source === WalletSource.Privy && connection.platform === 'eth')
            ?.address ?? null
    );
}

export async function getPrivyEvmAddress(): Promise<string | null> {
    const { connected } = await queryClient.ensureQueryData(queryMyAllConnections);
    return resolvePrivyEvmAddress(connected);
}
