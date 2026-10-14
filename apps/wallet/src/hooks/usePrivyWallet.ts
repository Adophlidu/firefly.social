import { isSameEthereumAddress, isSameSolanaAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { ConnectionController as CoreConnectionController } from '@reown/appkit-controllers';
import { useAtomValue } from 'jotai';
import { useEffect, useState } from 'react';

import { evmWalletAddressAtom, solanaWalletAddressAtom } from '#/store/embeddedWallets.js';

type WalletNamespace = 'eip155' | 'solana';

// Unfiltered by the active connector: getConnectionsData would hide every
// non-active connection while multiWallet resolves false (the pre-init
// window), and membership does not need the filtered view.
function readConnectionAddresses(): Record<WalletNamespace, string[]> {
    const read = (namespace: WalletNamespace) =>
        CoreConnectionController.getConnections(namespace).flatMap((connection) =>
            connection.accounts.map((account) => account.address),
        );
    return { eip155: read('eip155'), solana: read('solana') };
}

function useConnectionAddresses(): Record<WalletNamespace, string[]> {
    const [addresses, setAddresses] = useState<Record<WalletNamespace, string[]>>(readConnectionAddresses);

    useEffect(
        () => CoreConnectionController.subscribeKey('connections', () => setAddresses(readConnectionAddresses())),
        [],
    );

    return addresses;
}

export function usePrivyWallet() {
    const evmAddress = useAtomValue(evmWalletAddressAtom);
    const solanaAddress = useAtomValue(solanaWalletAddressAtom);

    // Readiness means "the embedded wallets are connected", not "they are the
    // active connection": with multiWallet on, an external wallet can be the
    // current account while the embedded wallets stay connected (FW-8241).
    const connectionAddresses = useConnectionAddresses();

    const isPrivyReady =
        !!evmAddress &&
        !!solanaAddress &&
        connectionAddresses.eip155.some((address) => isSameEthereumAddress(address, evmAddress)) &&
        connectionAddresses.solana.some((address) => isSameSolanaAddress(address, solanaAddress));

    return {
        isLoading: !isPrivyReady,
        isPrivyReady,
        evmAddress: isPrivyReady ? evmAddress : null,
        solanaAddress: isPrivyReady ? solanaAddress : null,
    };
}
