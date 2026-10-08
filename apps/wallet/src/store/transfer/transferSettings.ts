import type { PrimitiveAtom } from 'jotai';
import { atomWithStorage, createJSONStorage } from 'jotai/utils';

import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import type { RememberedTransferToken } from '#/helpers/transfer/defaultToken.js';
import { transferPairStorageKey } from '#/helpers/transfer/routeMatrix.js';

const localStorageJson =
    typeof window !== 'undefined'
        ? createJSONStorage<RememberedTransferToken | null>(() => window.localStorage)
        : undefined;

const atomsByKey = new Map<string, PrimitiveAtom<RememberedTransferToken | null>>();

/**
 * Remembered transfer token per pair (`firefly-transfer-token:<from>:<to>`); one
 * atom instance per key so every reader of a pair shares the same storage entry.
 * A pair without a destination shares one inert atom — nothing to remember then.
 */
export function transferTokenAtom(from: PortfolioAccount, to: PortfolioAccount | null) {
    const key = to === null ? 'firefly-transfer-token:unpaired' : transferPairStorageKey({ from, to });
    let atom = atomsByKey.get(key);
    if (!atom) {
        atom = atomWithStorage<RememberedTransferToken | null>(key, null, localStorageJson, { getOnInit: true });
        atomsByKey.set(key, atom);
    }
    return atom;
}
