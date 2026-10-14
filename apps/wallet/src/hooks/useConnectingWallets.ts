import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import type { Connection } from '@reown/appkit/react';
import { useAppKitAccount } from '@reown/appkit/react';
import {
    AssetUtil as CoreAssetUtil,
    ConnectionController as CoreConnectionController,
    ConnectionControllerUtil as CoreConnectionControllerUtil,
    ConnectorController as CoreConnectorController,
} from '@reown/appkit-controllers';
import { useEffect, useMemo, useState } from 'react';

import { walletConnectIcon, walletConnectId } from '#/constants/reown.js';
import {
    runAsUserConnectionChange,
    type WalletNamespace,
    writeActiveConnectingWallet,
} from '#/helpers/activeConnectingWallet.js';
import { useWalletDomainNames } from '#/hooks/useWalletDomainNames.js';

export interface ConnectingWallet {
    key: string;
    address: string;
    /** ENS/domain when known, else the raw address for the caller to format. */
    displayName: string;
    name: string;
    icon?: string;
    namespace: WalletNamespace;
    connection: Connection;
    isActive: boolean;
    isEmbedded: boolean;
}

function buildRows(connections: Connection[], namespace: WalletNamespace, activeAddress?: string) {
    return connections.flatMap((connection) => {
        const connector = CoreConnectorController.getConnectorById(connection.connectorId);
        const connectorImage = CoreAssetUtil.getConnectorImage(connector);
        const isWalletConnect =
            connection.connectorId?.toLowerCase() === walletConnectId.toLowerCase() ||
            connector?.name?.toLowerCase() === 'walletconnect';
        return connection.accounts.map((account) => ({
            key: `${namespace}:${account.address}`,
            address: account.address,
            displayName: account.address,
            name: connector?.name ?? connection.connectorId ?? 'Unknown',
            icon: isWalletConnect ? walletConnectIcon : connectorImage,
            namespace,
            connection,
            isActive: !!activeAddress && account.address.toLowerCase() === activeAddress.toLowerCase(),
            isEmbedded: connection.connectorId === PRIVY_CONNECTOR_ID,
        }));
    });
}

/**
 * Every connected account across both namespaces — embedded Firefly wallets
 * plus external wallets — with the active account flagged, for the Connecting
 * Wallets page (FW-8181).
 */
export function useConnectingWallets() {
    const [connectionsByNamespace, setConnectionsByNamespace] = useState<Record<WalletNamespace, Connection[]>>({
        eip155: [],
        solana: [],
    });
    const [, setTick] = useState(0);
    const evmAccount = useAppKitAccount({ namespace: 'eip155' });
    const solanaAccount = useAppKitAccount({ namespace: 'solana' });

    useEffect(() => {
        const read = () => {
            setConnectionsByNamespace({
                eip155: CoreConnectionControllerUtil.getConnectionsData('eip155').connections,
                solana: CoreConnectionControllerUtil.getConnectionsData('solana').connections,
            });
        };
        read();

        const subscribers = [
            CoreConnectionController.subscribeKey('connections', read),
            CoreConnectorController.subscribeKey('activeConnectorIds', () => setTick((t) => t + 1)),
        ];
        return () => {
            subscribers.forEach((unsubscribe) => unsubscribe());
        };
    }, []);

    const evmRows = useMemo(
        () => buildRows(connectionsByNamespace.eip155, 'eip155', evmAccount.address),
        [connectionsByNamespace.eip155, evmAccount.address],
    );
    const solanaRows = useMemo(
        () => buildRows(connectionsByNamespace.solana, 'solana', solanaAccount.address),
        [connectionsByNamespace.solana, solanaAccount.address],
    );

    const domainNames = useWalletDomainNames(
        evmAccount.address ?? connectionsByNamespace.eip155[0]?.accounts[0]?.address,
        solanaAccount.address ?? connectionsByNamespace.solana[0]?.accounts[0]?.address,
    );

    const withNames = useMemo(
        () =>
            [...evmRows, ...solanaRows].map((row) => ({
                ...row,
                displayName:
                    domainNames.get(row.namespace === 'eip155' ? row.address.toLowerCase() : row.address) ??
                    row.address,
            })),
        [domainNames, evmRows, solanaRows],
    );

    return {
        fireflyWallets: withNames.filter((row) => row.isEmbedded),
        externalWallets: withNames.filter((row) => !row.isEmbedded),
    };
}

/** Switch the active account of a namespace to another connected wallet. */
export async function switchConnectingWallet(row: Pick<ConnectingWallet, 'address' | 'connection' | 'namespace'>) {
    await runAsUserConnectionChange(async () => {
        await CoreConnectionController.switchConnection({
            connection: row.connection,
            namespace: row.namespace,
        });
        // Remember the choice — embedded included — so boot can re-assert it
        // after the Privy automator re-points the active account (FW-8285).
        writeActiveConnectingWallet(row.namespace, {
            connectorId: row.connection.connectorId,
            address: row.address,
        });
    });
}
