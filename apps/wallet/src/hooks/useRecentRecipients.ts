import type { NetworkType } from '@dimensiondev/enums';
import { useAtomValue } from 'jotai';

import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { store } from '#/store/index.js';
import { mergeRecentRecipient, type RecentRecipient, recentRecipientsAtom } from '#/store/send/recentRecipients.js';

/** Recent recipients of one account, newest first (client-local until the backend endpoint ships). */
export function useRecentRecipients(account: PortfolioAccount) {
    return useAtomValue(recentRecipientsAtom(account));
}

/** Records a completed send into the account's capped recent list. */
export function recordRecentRecipient(account: PortfolioAccount, entry: RecentRecipient) {
    store.set(recentRecipientsAtom(account), mergeRecentRecipient(store.get(recentRecipientsAtom(account)), entry));
}

/** Recents filtered to the network the picked token lives on. */
export function filterRecipientsByNetwork(recents: RecentRecipient[], networkType: NetworkType) {
    return recents.filter((recipient) => recipient.networkType === networkType);
}
