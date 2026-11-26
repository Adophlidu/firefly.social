import type { PrimitiveAtom } from 'jotai';
import { atomWithStorage, createJSONStorage } from 'jotai/utils';

import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';

/** Last network (and token, for the whitelisted accounts) picked in the deposit flow. */
export interface RememberedDepositSelection {
    chainId: number;
    tokenAddress?: string;
}

const localStorageJson =
    typeof window !== 'undefined'
        ? createJSONStorage<RememberedDepositSelection | null>(() => window.localStorage)
        : undefined;

const atomsByKey = new Map<string, PrimitiveAtom<RememberedDepositSelection | null>>();

/**
 * Remembered deposit selection per account (`firefly-deposit-selection:<account>`):
 * tokens remembers its network, the whitelist accounts (predictions/perps)
 * remember token + network, so the second entry can skip straight to the QR page.
 */
export function depositSelectionAtom(account: PortfolioAccount) {
    const key = `firefly-deposit-selection:${account}`;
    let atom = atomsByKey.get(key);
    if (!atom) {
        atom = atomWithStorage<RememberedDepositSelection | null>(key, null, localStorageJson, {
            getOnInit: true,
        });
        atomsByKey.set(key, atom);
    }
    return atom;
}
