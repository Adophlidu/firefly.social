import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { isWhitelistDepositAccount } from '#/helpers/deposit/depositAccounts.js';

/** The remembered pick (shape of `depositSelectionAtom`'s value). */
export interface RememberedDepositPick {
    chainId: number;
    tokenAddress?: string;
}

export type DepositEntryTarget =
    | { to: '/deposit/method' }
    | { to: '/deposit/token' }
    | { to: '/deposit/qr'; chainId: number; tokenAddress?: string };

/**
 * Where entering the deposit flow lands (FW-8185): the tokens account always
 * opens "Select Method" — its remembered network only skips that method's
 * Network step, see `resolveTokensCryptoTarget`; a whitelist account
 * (predictions/perps, FW-8386) jumps straight to the remembered token's
 * QR, else starts at "Select Token".
 */
export function resolveDepositEntryTarget(
    account: PortfolioAccount,
    remembered: RememberedDepositPick | null,
): DepositEntryTarget {
    if (account === 'tokens') return { to: '/deposit/method' };
    if (isWhitelistDepositAccount(account) && remembered) {
        return { to: '/deposit/qr', chainId: remembered.chainId, tokenAddress: remembered.tokenAddress };
    }
    return { to: '/deposit/token' };
}

/** Select Method's crypto row: a remembered network skips straight to its QR. */
export function resolveTokensCryptoTarget(
    remembered: RememberedDepositPick | null,
): { to: '/deposit/network' } | { to: '/deposit/qr'; chainId: number } {
    return remembered ? { to: '/deposit/qr', chainId: remembered.chainId } : { to: '/deposit/network' };
}
