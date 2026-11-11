import type { TransactionHistoryItem } from '#/providers/types/Firefly.js';
import { type ActivitySettings, MICRO_TRANSACTION_USD_THRESHOLD } from '#/store/activitySettings.js';

/** Total USD value moved by a transaction (sends + receives at token price). */
export function transactionUsdValue(item: TransactionHistoryItem): number {
    const actions = [...item.token_sends, ...item.token_receives];
    return actions.reduce((total, action) => {
        const price = Number.parseFloat(action.token.price);
        const amount = Number.parseFloat(action.amount);
        if (!Number.isFinite(price) || !Number.isFinite(amount)) return total;
        return total + price * amount;
    }, 0);
}

/**
 * Micro transaction: total moved value below the dust threshold. Items whose
 * tokens have no price data are kept (never silently hidden).
 */
export function isMicroTransaction(item: TransactionHistoryItem): boolean {
    const actions = [...item.token_sends, ...item.token_receives];
    if (!actions.length || actions.some((action) => !action.token.price)) return false;
    return transactionUsdValue(item) < MICRO_TRANSACTION_USD_THRESHOLD;
}

/**
 * Relay executes Firefly's predict/perps sub-account withdrawals and bridge
 * deliveries, so its receive-only rows are legs the user initiated. Spam
 * airdrops are plain transfers, never relayed.
 */
const RELAY_PROJECT_NAME = 'Relay';

const NO_OWN_ADDRESSES = new Set<string>();

/**
 * Unusual activity heuristic: a pure incoming transfer the wallet did not
 * initiate (receive-only, no sends) — the typical airdrop/spam shape. Relayed
 * deliveries and receives from one of the user's own addresses (a Polymarket
 * proxy or another own wallet) are excluded.
 */
export function isUnusualActivity(
    item: TransactionHistoryItem,
    ownAddresses: ReadonlySet<string> = NO_OWN_ADDRESSES,
): boolean {
    if (item.token_receives.length === 0 || item.token_sends.length > 0) return false;
    if (item.project_name === RELAY_PROJECT_NAME) return false;
    return !item.token_receives.some((receive) => ownAddresses.has(receive.sender.toLowerCase()));
}

export function filterTransactionHistory(
    items: readonly TransactionHistoryItem[],
    settings: ActivitySettings,
    ownAddresses: ReadonlySet<string> = NO_OWN_ADDRESSES,
): TransactionHistoryItem[] {
    if (!settings.hideMicrotransactions && !settings.hideUnusualActivities) return [...items];
    return items.filter((item) => {
        if (settings.hideMicrotransactions && isMicroTransaction(item)) return false;
        if (settings.hideUnusualActivities && isUnusualActivity(item, ownAddresses)) return false;
        return true;
    });
}
