import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';

import type { ChainNamespace } from '#/types/utility.js';

export const resolveAppKitNetworkName = createLookupTableResolver<ChainNamespace, string>(
    {
        eip155: 'EVM',
        solana: 'Solana',
        polkadot: 'Polkadot',
        bip122: 'Bitcoin',
        cosmos: 'Cosmos',
        sui: 'Sui',
        ton: 'Ton',
        stacks: 'Stacks',
        tron: 'Tron',
        stellar: 'Stellar',
    },
    (namespace: ChainNamespace) => {
        safeUnreachable(namespace as never);
        return '';
    },
);
