import { isTransferLeg, TRANSFER_ACCOUNT_DESCRIPTORS } from '#/helpers/transfer/accounts/registry.js';

/** The three wallet sub-accounts (FW-8181). */
export type PortfolioAccount = 'tokens' | 'predictions' | 'perps';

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
    const accounts = [...TRANSFER_ACCOUNT_DESCRIPTORS]
        .sort((a, b) => a.defaultRank - b.defaultRank)
        .map(({ id }) => id)
        .filter((account) => perpsEnabled || account !== 'perps');
    const source = anchor && accounts.includes(anchor) ? anchor : null;
    if (!source) {
        const sorted = [...accounts].sort((a, b) => Number(perAccount[b] ?? 0) - Number(perAccount[a] ?? 0));
        const from = sorted[0];
        const to = sorted.findLast((account) => from && isTransferLeg(from, account));
        if (!from || !to) return { from: 'tokens', to: 'predictions' };
        return { from, to };
    }
    const others = accounts.filter((account) => isTransferLeg(source, account));
    const sorted = [...others].sort((a, b) => Number(perAccount[a] ?? 0) - Number(perAccount[b] ?? 0));
    const lowest = sorted[0];
    const tied = sorted.filter((account) => Number(perAccount[account] ?? 0) === Number(perAccount[lowest] ?? 0));
    if (!lowest || tied.length > 1) return { from: source, to: source === 'tokens' ? 'predictions' : 'tokens' };
    return { from: source, to: lowest };
}
