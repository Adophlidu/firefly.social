import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';

export interface SwapContextEvmWallet {
    evmAddress: string | null;
    evmWalletName: string;
    isPrivyReady: boolean;
    isLoading: boolean;
}

/** Structural slice of wagmi's `useConnections()` rows, so plain fixtures work in tests. */
export type SwapContextConnections = ReadonlyArray<{
    accounts: readonly string[];
    connector: { id: string; name?: string | undefined };
}>;

/**
 * Which EVM wallet the in-wallet swap UI pays and signs from (FW-8284): the
 * external wallet made active on Connecting Wallets, else the embedded one
 * (Figma 2699:22233). When an external wallet is active, swap must not wait
 * for Privy readiness — signing goes through its own connector.
 */
export function resolveSwapContextEvmWallet(options: {
    activeAppKitEvmAddress: string | null | undefined;
    embedded: Pick<SwapContextEvmWallet, 'evmAddress' | 'isPrivyReady' | 'isLoading'>;
    connections: SwapContextConnections;
}): SwapContextEvmWallet {
    const { activeAppKitEvmAddress, embedded, connections } = options;

    const connection = activeAppKitEvmAddress
        ? connections.find((wallet) =>
              wallet.accounts.some((account) => isSameEthereumAddress(account, activeAppKitEvmAddress)),
          )
        : undefined;
    // By connector, not only address: the embedded address is null until Privy is ready.
    const isEmbedded =
        connection?.connector.id === PRIVY_CONNECTOR_ID ||
        isSameEthereumAddress(activeAppKitEvmAddress, embedded.evmAddress);

    if (activeAppKitEvmAddress && !isEmbedded) {
        return {
            evmAddress: activeAppKitEvmAddress,
            evmWalletName: connection?.connector.name ?? 'External',
            isPrivyReady: true,
            isLoading: false,
        };
    }

    return {
        evmAddress: embedded.evmAddress,
        evmWalletName: 'Embedded',
        isPrivyReady: embedded.isPrivyReady,
        isLoading: embedded.isLoading,
    };
}
