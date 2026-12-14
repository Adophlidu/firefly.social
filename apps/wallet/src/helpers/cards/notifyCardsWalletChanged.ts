import {
    CARDS_WALLET_CHANGED_EVENT,
    type CardsWalletChangedData,
    IframeBridgeMethod,
    iframeBridgeProvider,
} from '@dimensiondev/iframe-bridge';

import { queryClient } from '#/configs/queryClient.js';
import { CARDS_QUERY_KEYS } from '#/constants/cards.js';

/**
 * Call once after a Cards deposit, withdraw, transfer or buyback settles: refreshes the wallet's own
 * Cards queries and tells the host, which refreshes its Cards pages (the notify is not buffered, so
 * the wallet never relies on the host for its own data).
 */
export function notifyCardsWalletChanged(data: CardsWalletChangedData): void {
    void queryClient.invalidateQueries({ queryKey: CARDS_QUERY_KEYS.all });
    void iframeBridgeProvider
        .request(IframeBridgeMethod.FIREFLY_WALLET_NOTIFY, { type: CARDS_WALLET_CHANGED_EVENT, data })
        .catch(() => {
            // No host (standalone wallet) or an old host: nothing to refresh there.
        });
}
