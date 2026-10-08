import type { CustomTokenType } from '@dimensiondev/enums';
import { atom } from 'jotai';
import { atomWithStorage, unwrap } from 'jotai/utils';
import type { Address } from 'viem';

import { createPersistStorage } from '#/helpers/createPersistStorage.js';

export interface ERC20Token {
    type: CustomTokenType.ERC20;
    logoURI: string;
    chainId: number;
    address: Address;
    name: string;
    symbol: string;
    decimals: number;
}

interface CustomTokensStorableStore {
    state: {
        tokens: Record<string, ERC20Token>;
    };
    version: number;
}

const customTokensStorageAtom = atomWithStorage<CustomTokensStorableStore>(
    'custom-tokens',
    { state: { tokens: {} }, version: 0 },
    createPersistStorage('custom-tokens'),
    {
        getOnInit: true,
    },
);

const customTokensAtom = atom(async (get) => {
    const state = await get(customTokensStorageAtom);
    if (!state || (typeof state === 'object' && 'then' in state)) {
        return [];
    }
    return Object.values(state.state.tokens);
});

// Read-side wrapper: underlying storage is async (localforage), so reading
// customTokensAtom directly suspends. Unwrap returns a sync fallback instead.
export const customTokensUnwrappedAtom = unwrap(customTokensAtom, (prev) => prev ?? []);
