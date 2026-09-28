import { safeUnreachable } from '@dimensiondev/utils/unreachable';

/** The three wallet sub-accounts (FW-8181). */
export type PortfolioAccount = 'tokens' | 'predictions' | 'perps';

/** Route of each account's send/withdraw entry (v1 maps onto existing flows). */
export function resolveAccountSendRoute(account: PortfolioAccount): string {
    switch (account) {
        case 'tokens':
            return '/send/tokens';
        case 'predictions':
            return '/bet/withdraw';
        case 'perps':
            return '/perps/withdraw';
        default:
            safeUnreachable(account);
            return '/send/tokens';
    }
}

/**
 * Jira transfer defaults: on the wallets home the pair is the global
 * highest-USD → lowest account (a full tie keeps the declared order via the
 * stable sort). On a sub-account page (`anchor`) that page's account is the
 * source and the destination the lowest-USD of the others — tokens by default,
 * or predictions when the anchor is tokens. Unreadable values count as 0.
 */
export function resolveTransferPair(
    perAccount: Record<PortfolioAccount, string>,
    perpsEnabled: boolean,
    anchor?: PortfolioAccount,
): { from: PortfolioAccount; to: PortfolioAccount } {
    const accounts: PortfolioAccount[] = ['tokens', 'predictions', ...(perpsEnabled ? (['perps'] as const) : [])];
    const source = anchor && accounts.includes(anchor) ? anchor : null;
    if (!source) {
        const sorted = [...accounts].sort((a, b) => Number(perAccount[b] ?? 0) - Number(perAccount[a] ?? 0));
        const from = sorted[0];
        const to = sorted[sorted.length - 1];
        if (!from || !to || from === to) return { from: 'tokens', to: 'predictions' };
        return { from, to };
    }
    const others = accounts.filter((account) => account !== source);
    const sorted = [...others].sort((a, b) => Number(perAccount[a] ?? 0) - Number(perAccount[b] ?? 0));
    const lowest = sorted[0];
    const tied = sorted.filter((account) => Number(perAccount[account] ?? 0) === Number(perAccount[lowest] ?? 0));
    if (!lowest || tied.length > 1) return { from: source, to: source === 'tokens' ? 'predictions' : 'tokens' };
    return { from: source, to: lowest };
}
