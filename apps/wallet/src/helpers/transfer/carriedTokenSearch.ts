import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';

/**
 * Token search params carried into the next navigation when only the To side
 * changes (FW-8230). Tokens legs re-resolve their default per pair — remembered
 * atom plus the Arbitrum preference toward Perps — so without carrying, the
 * From pill re-picks another token/chain on every To switch. The whitelisted
 * accounts derive their token regardless (predictions whitelist, locked Perps
 * USDC), so nothing is carried there; an unresolved token falls back to the
 * new pair's default.
 */
export function carryTransferTokenSearch(
    from: PortfolioAccount,
    address: string | undefined,
    chainId: number | undefined,
): { address?: string; chainId?: number } {
    if (from !== 'tokens' || !address || chainId === undefined) return {};
    return { address, chainId };
}
