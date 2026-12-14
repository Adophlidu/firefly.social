import { isDefaultTransferLeg, TRANSFER_ACCOUNT_DESCRIPTORS } from '#/helpers/transfer/accounts/registry.js';

/** The wallet sub-accounts (FW-8181); `cards` is the Renaiss Cards account (FW-8222). */
export type PortfolioAccount = 'tokens' | 'predictions' | 'perps' | 'cards';

/**
 * Jira transfer defaults: on the wallets home the pair is the global
 * highest-USD → lowest account (a full tie keeps the declared order via the
 * stable sort). On a sub-account page (`anchor`) that page's account is the
 * source and the destination the lowest-USD of the others — tokens by default,
 * or predictions when the anchor is tokens. Unreadable values count as 0.
 *
 * With Cards enabled the default is never a Cards ↔ Predictions/Perps composite
 * (Cards `defaultsToHub`; the user may still pick one): Cards as the source
 * always goes to Tokens, and a Cards destination is skipped for the next-lowest
 * account unless the source is Tokens. Cards ranks second (`defaultRank`) so a
 * full tie keeps the pre-Cards default.
 */
export function resolveTransferPair(
    perAccount: Record<PortfolioAccount, string | undefined>,
    perpsEnabled: boolean,
    anchor?: PortfolioAccount,
    cardsEnabled = false,
): { from: PortfolioAccount; to: PortfolioAccount } {
    const accounts = [...TRANSFER_ACCOUNT_DESCRIPTORS]
        .sort((a, b) => a.defaultRank - b.defaultRank)
        .map(({ id }) => id)
        .filter((account) => (perpsEnabled || account !== 'perps') && (cardsEnabled || account !== 'cards'));
    const value = (account: PortfolioAccount) => Number(perAccount[account] ?? 0) || 0;
    const source = anchor && accounts.includes(anchor) ? anchor : null;
    if (!source) {
        const sorted = [...accounts].sort((a, b) => value(b) - value(a));
        const from = sorted[0];
        const to = sorted.findLast((account) => from && isDefaultTransferLeg(from, account));
        if (!from || !to) return { from: 'tokens', to: 'predictions' };
        return { from, to };
    }
    const others = accounts.filter((account) => isDefaultTransferLeg(source, account));
    const sorted = [...others].sort((a, b) => value(a) - value(b));
    const lowest = sorted[0];
    const tied = sorted.filter((account) => value(account) === value(lowest));
    if (!lowest || tied.length > 1) return { from: source, to: source === 'tokens' ? 'predictions' : 'tokens' };
    return { from: source, to: lowest };
}
