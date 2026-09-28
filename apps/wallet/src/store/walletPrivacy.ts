import { atomWithStorage, createJSONStorage } from 'jotai/utils';

/**
 * Global privacy mask for wallet balances (FW-8181). When on, every amount in the
 * wallet home and portfolio cards renders as "****" instead of a number.
 */
export const walletPrivacyMaskedAtom = atomWithStorage<boolean>(
    'firefly-wallet-privacy-masked',
    false,
    typeof window !== 'undefined' ? createJSONStorage(() => window.localStorage) : undefined,
    {
        getOnInit: true,
    },
);
