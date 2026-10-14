import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { useAppKitAccount } from '@reown/appkit/react';
import {
    ConnectionController as CoreConnectionController,
    ConnectionControllerUtil as CoreConnectionControllerUtil,
} from '@reown/appkit-controllers';
import { ClientOnly } from '@tanstack/react-router';
import { memo, useEffect, useState } from 'react';

import {
    isEmbeddedWalletActive,
    isUserConnectionChangeInFlight,
    pickConnectionToRestore,
    readActiveConnectingWallet,
    runAsUserConnectionChange,
    type WalletNamespace,
} from '#/helpers/activeConnectingWallet.js';
import { logger } from '#/lib/Logger.js';

const NAMESPACES: WalletNamespace[] = ['eip155', 'solana'];

/**
 * Re-asserts the user's chosen active connecting wallet after boot. AppKit's
 * own persistence loses to PrivyWalletAutomator: the embedded connector cannot
 * be restored by `reconnect`, so the automator late-fires a raw wagmi connect
 * that re-points the active account to the embedded wallet and overwrites
 * appkit's persisted active-connector key (FW-8285). Re-evaluated on every
 * connections change, so it also heals that late clobber; the automator only
 * runs while no embedded connection exists, so the two never fight. A stale
 * key (wallet no longer connected) is a no-op.
 */
const RestoreActiveConnectingWalletBase = memo(function RestoreActiveConnectingWallet() {
    const evmAccount = useAppKitAccount({ namespace: 'eip155' });
    const solanaAccount = useAppKitAccount({ namespace: 'solana' });
    // Connections restore asynchronously after boot; re-run when they land.
    const [connectionsTick, setConnectionsTick] = useState(0);

    useEffect(() => {
        return CoreConnectionController.subscribeKey('connections', () => setConnectionsTick((tick) => tick + 1));
    }, []);

    useEffect(() => {
        // A user-initiated switch is landing; the persisted entry still names
        // the previous wallet until its own write lands (FW-8285).
        if (isUserConnectionChangeInFlight()) return;

        const activeAddresses: Record<WalletNamespace, string | undefined> = {
            eip155: evmAccount.address,
            solana: solanaAccount.address,
        };
        for (const namespace of NAMESPACES) {
            const persisted = readActiveConnectingWallet(namespace);
            // The embedded wallet needs no re-assert: the automator makes it
            // active, and persisting it is what ends the re-assert after a
            // manual toggle back.
            if (!persisted || persisted.connectorId === PRIVY_CONNECTOR_ID) continue;

            const connections = CoreConnectionControllerUtil.getConnectionsData(namespace).connections;
            // Heal only the automator's clobber — the embedded wallet sitting
            // active although the user chose an external one. Any other active
            // wallet (a modal connect, an account switch) is deliberate.
            if (!isEmbeddedWalletActive(activeAddresses[namespace], connections)) continue;
            const connection = pickConnectionToRestore(persisted, connections);
            if (!connection) continue;
            // Guarded so the connections change it triggers can't re-fire it mid-switch.
            runAsUserConnectionChange(() => CoreConnectionController.switchConnection({ connection, namespace })).catch(
                (error) => {
                    logger.warn(`Failed to restore the active ${namespace} wallet`, error);
                },
            );
        }
    }, [evmAccount.address, solanaAccount.address, connectionsTick]);

    return null;
});

export function RestoreActiveConnectingWallet() {
    return (
        <ClientOnly>
            <RestoreActiveConnectingWalletBase />
        </ClientOnly>
    );
}
