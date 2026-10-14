import type { AppKitNetwork } from '@reown/appkit/networks';

/**
 * The EVM networks appkit may offer. Testnets (viem's `testnet` flag, e.g.
 * baseSepolia/lensTestnet/monadTestnet) stay wired into wagmi for the embedded
 * wallet but must not appear in appkit: connecting on one leaves every later
 * interaction failing with nowhere to switch (FW-8286). Pure array-in/array-out
 * so tests never import configs/wagmiClient.js, which instantiates the adapter.
 */
export function selectAppKitEvmNetworks(networks: AppKitNetwork[]): AppKitNetwork[] {
    return networks.filter((network) => network.testnet !== true);
}

/** Whether an EVM chain id is one of the given (already filtered) networks. */
export function isSupportedAppKitEvmChain(networks: AppKitNetwork[], chainId: number): boolean {
    return networks.some((network) => network.id === chainId);
}
