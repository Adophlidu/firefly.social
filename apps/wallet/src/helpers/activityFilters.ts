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
 * Unusual activity heuristic: a pure incoming transfer the wallet did not
 * initiate (receive-only, no sends) — the typical airdrop/spam shape.
 */
export function isUnusualActivity(item: TransactionHistoryItem): boolean {
    return item.token_receives.length > 0 && item.token_sends.length === 0;
}

export function filterTransactionHistory(
    items: readonly TransactionHistoryItem[],
    settings: ActivitySettings,
): TransactionHistoryItem[] {
    if (!settings.hideMicrotransactions && !settings.hideUnusualActivities) return [...items];
    return items.filter((item) => {
        if (settings.hideMicrotransactions && isMicroTransaction(item)) return false;
        if (settings.hideUnusualActivities && isUnusualActivity(item)) return false;
        return true;
    });
}
