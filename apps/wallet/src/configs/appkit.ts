import { envs } from '@dimensiondev/envs/wallet';
import type { AppKitNetwork } from '@reown/appkit/networks';
import { createAppKit } from '@reown/appkit/react';
import { OptionsController } from '@reown/appkit-controllers';

import { solanaAdapter, solanaNetworks } from '#/configs/solanaClient.js';
import { wagmiAdapter, wagmiNetworks } from '#/configs/wagmiClient.js';

const networks = [...wagmiNetworks, ...solanaNetworks] as [AppKitNetwork, ...AppKitNetwork[]];

// Exported so the Connecting Wallets page can open the connect modal (FW-8181).
export const appKit = createAppKit({
    adapters: [wagmiAdapter, solanaAdapter],
    networks,
    projectId: envs.external.NEXT_PUBLIC_W3M_PROJECT_ID,
    showWallets: false,
    features: {
        email: false,
        socials: [],
    },
});

// appkit resolves multiWallet from the remote project config and ignores the
// local feature flag (ConfigUtil.processFeature), defaulting to false. Off, it
// keeps one active connector per namespace: getConnectionsData hides every
// other row, and each accountChanged force-disconnects the previous connector
// (ConnectionController.disconnect) — so the embedded wallet and an external
// one keep tearing each other down (FW-8241), and the disconnect of an
// injected connector revokes the per-origin eth_accounts grant shared with the
// host (FW-7834). Set it synchronously — init's connection sync runs before
// the remote fetch resolves — and re-assert whenever the config lands so the
// fetch cannot clobber it.
appKit.updateRemoteFeatures({ multiWallet: true });
OptionsController.subscribeKey('remoteFeatures', (features) => {
    if (!features?.multiWallet) appKit.updateRemoteFeatures({ multiWallet: true });
});
