import type { NetworkType } from '@dimensiondev/enums';
import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';
import type { PrimitiveAtom } from 'jotai';
import { atomWithStorage, createJSONStorage } from 'jotai/utils';

import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';

/** A recipient the user has sent to, for the Send flow's "Recent" section. */
export interface RecentRecipient {
    address: string;
    networkType: NetworkType;
    label?: string;
    avatar?: string;
}

/** Client-local cap until the backend recipients endpoint ships (FW-8185 gap 6). */
export const RECENT_RECIPIENTS_CAP = 10;

function isSameRecipient(a: RecentRecipient, b: RecentRecipient): boolean {
    return a.networkType === b.networkType && isSameAddress(a.address, b.address);
}

/** Newest first, deduped by address + network, capped. */
export function mergeRecentRecipient(list: readonly RecentRecipient[], entry: RecentRecipient): RecentRecipient[] {
    return [entry, ...list.filter((item) => !isSameRecipient(item, entry))].slice(0, RECENT_RECIPIENTS_CAP);
}

const localStorageJson =
    typeof window !== 'undefined' ? createJSONStorage<RecentRecipient[]>(() => window.localStorage) : undefined;

const atomsByKey = new Map<string, PrimitiveAtom<RecentRecipient[]>>();

/** Recent send recipients per account (`firefly-send-recent-recipients:<account>`). */
export function recentRecipientsAtom(account: PortfolioAccount) {
    const key = `firefly-send-recent-recipients:${account}`;
    let atom = atomsByKey.get(key);
    if (!atom) {
        atom = atomWithStorage<RecentRecipient[]>(key, [], localStorageJson, { getOnInit: true });
        atomsByKey.set(key, atom);
    }
    return atom;
}
