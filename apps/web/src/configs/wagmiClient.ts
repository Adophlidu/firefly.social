'use client';

import {
    ETHEREUM_RPC_URL,
    LENS_RPC_URL,
    OPTIMISM_RPC_URL,
    POLYGON_RPC_URL,
    ROBINHOOD_RPC_URL,
} from '@dimensiondev/constants/static';
import { envs } from '@dimensiondev/envs/web';
import type { AppKitNetwork } from '@reown/appkit/networks';
import { WagmiAdapter } from '@reown/appkit-adapter-wagmi';
import { fantom, lens, mainnet, optimism, polygon, robinhood } from 'viem/chains';
import { http } from 'wagmi';

import { wagmiChains } from '#/configs/wagmiChains.js';
import { registerWagmiConfig } from '#/configs/wagmiConfigHolder.js';
import { createPrivyConnector } from '#/connectors/PrivyConnector.js';

export const wagmiNetworks = [...wagmiChains] as AppKitNetwork[];

const privyConnector = createPrivyConnector();

export const wagmiAdapter = new WagmiAdapter({
    projectId: envs.external.NEXT_PUBLIC_W3M_PROJECT_ID,
    networks: wagmiNetworks,
    // Keep in sync with `wagmiTransportUrls` in configs/wagmiChains.ts, which the
    // fallback config uses for the same chains. Chains not listed here use the
    // transport the AppKit adapter derives for them.
    transports: {
        [mainnet.id]: http(ETHEREUM_RPC_URL),
        [optimism.id]: http(OPTIMISM_RPC_URL),
        [polygon.id]: http(POLYGON_RPC_URL),
        [lens.id]: http(LENS_RPC_URL),
        [fantom.id]: http('https://rpc.ftm.tools'),
        [robinhood.id]: http(ROBINHOOD_RPC_URL),
    },
    connectors: [privyConnector],
});

export const wagmiConfig = wagmiAdapter.wagmiConfig;

// The wallet iframe shares this origin with the host, and appkit's unprefixed
// storage keys carry its WalletConnect connections into the host too. Without
// host-side WalletConnect history, the wagmi connector's staleness check sees
// an empty requestedChains list and would DISCONNECT such an inherited session
// on the next isAuthorized. Prime the bookkeeping with every wagmi chain (the
// connector's isNewChainsStale: false mode) so inherited sessions are never
// treated as stale.
void wagmiConfig.storage?.setItem(
    'walletConnect.requestedChains',
    wagmiChains.map((chain) => chain.id),
);

// Make the real config available to synchronous read paths that otherwise use
// the fallback config (see configs/wagmiConfigHolder.ts).
registerWagmiConfig(wagmiConfig);
