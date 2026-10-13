import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';

/** The remembered pick (shape of `depositSelectionAtom`'s value). */
export interface RememberedDepositPick {
    chainId: number;
    tokenAddress?: string;
}

/**
 * The Transfer a Perps deposit collapses into (FW-8271): perps has no external
 * deposit address yet (backend FW-8185 gap 4), so its flow ends in a Token-account
 * transfer anyway — the pickers only delayed that.
 */
export const PERPS_DEPOSIT_TRANSFER_SEARCH = { from: 'tokens', to: 'perps' } as const;

export type DepositEntryTarget =
    | { to: '/deposit/method' }
    | { to: '/deposit/token' }
    | { to: '/deposit/qr'; chainId: number; tokenAddress?: string }
    | { to: '/transfer'; search: typeof PERPS_DEPOSIT_TRANSFER_SEARCH };

/**
 * Where entering the deposit flow lands (FW-8185): the tokens account always
 * opens "Select Method" — its remembered network only skips that method's
 * Network step, see `resolveTokensCryptoTarget`; predictions jumps straight to
 * the remembered token's QR, else starts at "Select Token"; perps has no QR
 * flow of its own and goes straight to the Transfer it ends in (FW-8271).
 */
export function resolveDepositEntryTarget(
    account: PortfolioAccount,
    remembered: RememberedDepositPick | null,
): DepositEntryTarget {
    if (account === 'tokens') return { to: '/deposit/method' };
    if (account === 'perps') return { to: '/transfer', search: PERPS_DEPOSIT_TRANSFER_SEARCH };
    if (remembered) return { to: '/deposit/qr', chainId: remembered.chainId, tokenAddress: remembered.tokenAddress };
    return { to: '/deposit/token' };
}

/** Select Method's crypto row: a remembered network skips straight to its QR. */
export function resolveTokensCryptoTarget(
    remembered: RememberedDepositPick | null,
): { to: '/deposit/network' } | { to: '/deposit/qr'; chainId: number } {
    return remembered ? { to: '/deposit/qr', chainId: remembered.chainId } : { to: '/deposit/network' };
}
