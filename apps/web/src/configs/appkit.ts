'use client';

import { IS_PRODUCTION } from '@dimensiondev/constants';
import { CHAIN_ICON_BASE_URL, SITE_DESCRIPTION, SITE_NAME } from '@dimensiondev/constants/static';
import { envs, SITE_URL } from '@dimensiondev/envs/web';
import type { AppKitNetwork } from '@reown/appkit/networks';
import { createAppKit } from '@reown/appkit/react';
import { lens, lensTestnet, robinhood } from 'viem/chains';

import { solanaAdapter, solanaNetworks } from '#/configs/solanaClient.js';
import { wagmiAdapter, wagmiNetworks } from '#/configs/wagmiClient.js';
import { keepEvmNamespaceFirst } from '#/configs/walletConnectEvmNamespace.js';
import { IS_MOBILE_DEVICE } from '#/constants/browser.js';
import { WalletId } from '#/constants/reown.js';

const networks = [...wagmiNetworks, ...solanaNetworks] as [AppKitNetwork, ...AppKitNetwork[]];

const metadata = {
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    icons: ['/image/firefly-light-avatar.png'],
};

const walletIds = IS_MOBILE_DEVICE
    ? [WalletId.CoinBase, WalletId.Rainbow, WalletId.OKX, WalletId.MetaMask, WalletId.Phantom]
    : [WalletId.MetaMask, WalletId.Rabby, WalletId.OKX, WalletId.Phantom, WalletId.Solflare];

export const appkit = createAppKit({
    adapters: [wagmiAdapter, solanaAdapter],
    networks,
    metadata,
    projectId: envs.external.NEXT_PUBLIC_W3M_PROJECT_ID,
    showWallets: false,
    // The wallet iframe is same-origin and shares appkit's unprefixed
    // `@appkit/*` localStorage keys, so wallets connected there restore here
    // too. A wallet sitting on a chain outside `networks` must not trap the
    // page in appkit's auto-opened UnsupportedChain modal — it can't be
    // closed (FW-8285), same flag as apps/wallet's instance.
    allowUnsupportedChain: true,
    features: {
        email: false,
        socials: [],
    },
    debug: !IS_PRODUCTION,
    featuredWalletIds: walletIds,
    themeVariables: {
        '--w3m-border-radius-master': '1px',
    },
    chainImages: {
        [lens.id]: `${CHAIN_ICON_BASE_URL}/lens.png`,
        [lensTestnet.id]: `${CHAIN_ICON_BASE_URL}/lens.png`,
        [robinhood.id]: `${CHAIN_ICON_BASE_URL}/robinhood.png`,
    },
});

// createAppKit() already initializes the WalletConnect UniversalProvider (it
// syncs the stored session on init), so this await adds nothing; the helper
// explains why the namespace order matters.
void appkit.getUniversalProvider().then((provider) => {
    if (provider) keepEvmNamespaceFirst(provider);
});
