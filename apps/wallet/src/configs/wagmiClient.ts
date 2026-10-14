import { ETHEREUM_RPC_URL, OPTIMISM_RPC_URL, POLYGON_RPC_URL, ROBINHOOD_RPC_URL } from '@dimensiondev/constants/static';
import { envs } from '@dimensiondev/envs/wallet';
import type { AppKitNetwork } from '@reown/appkit/networks';
import { WagmiAdapter } from '@reown/appkit-adapter-wagmi';
import { createStorage } from '@wagmi/core';
import { http } from 'viem';
import {
    arbitrum,
    aurora,
    avalanche,
    base,
    baseSepolia,
    blast,
    bsc,
    celo,
    confluxESpace,
    fantom,
    gnosis,
    hyperEvm,
    lens,
    lensTestnet,
    linea,
    mainnet,
    metis,
    monadTestnet,
    optimism,
    plasma,
    polygon,
    robinhood,
    scroll,
    xLayer,
    zkSync,
    zora,
} from 'viem/chains';

import { createPrivyWalletConnector } from '#/connectors/createPrivyWalletConnector.js';

const storage = createStorage({
    key: 'firefly-wallet',
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
});

export const wagmiNetworks = [
    mainnet,
    base,
    baseSepolia,
    bsc,
    polygon,
    optimism,
    arbitrum,
    gnosis,
    avalanche,
    blast,
    aurora,
    confluxESpace,
    fantom,
    xLayer,
    metis,
    zora,
    scroll,
    lens,
    lensTestnet,
    celo,
    zkSync,
    linea,
    monadTestnet,
    plasma,
    hyperEvm,
    robinhood,
] as AppKitNetwork[];

export const wagmiAdapter = new WagmiAdapter({
    projectId: envs.external.NEXT_PUBLIC_W3M_PROJECT_ID,
    networks: wagmiNetworks,
    transports: {
        [mainnet.id]: http(ETHEREUM_RPC_URL),
        [optimism.id]: http(OPTIMISM_RPC_URL),
        [polygon.id]: http(POLYGON_RPC_URL),
        [fantom.id]: http('https://rpc.ftm.tools'),
        [robinhood.id]: http(ROBINHOOD_RPC_URL),
    },
    storage,
    connectors: [createPrivyWalletConnector()],
    // MIPD stays on so installed EVM extensions register as connectors and
    // Choose Wallet can direct-connect them (FW-8241). The FW-7834 hazard this
    // once caused — this iframe revoking the host's shared per-origin
    // eth_accounts grant — is handled in PrivyWalletAutomator: it never
    // disconnects non-Privy connectors and keeps the embedded wallet as its own
    // wagmi connection, and embedded-only signers pick the Privy connector by
    // id.
});

export const config = wagmiAdapter.wagmiConfig;
