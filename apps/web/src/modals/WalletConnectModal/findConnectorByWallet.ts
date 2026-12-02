import {
    ChainController as CoreChainController,
    ConnectorController as CoreConnectorController,
} from '@reown/appkit-controllers';

import type { ChainNamespace } from '#/types/utility.js';

export function findConnectorByWallet(
    wallet: { id: string; rdns?: string | null },
    chainNamespace?: ChainNamespace | null,
) {
    const namespace = chainNamespace ?? CoreChainController.state.activeChain;
    if (!namespace) return;

    return CoreConnectorController.getConnector({ id: wallet.id, namespace });
}
