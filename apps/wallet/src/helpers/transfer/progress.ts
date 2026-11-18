import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { getDirectTransferLeg, getTransferAccountDescriptor } from '#/helpers/transfer/accounts/registry.js';

/**
 * What a running leg is waiting on. `preparing`: before anything is sent (chain switch, simulation,
 * quote, approval); `signing`: the wallet's signature review is open and waits for the user;
 * `submitting`: the withdraw request is going to the backend; `bridging`: the withdrawn funds are
 * travelling to the Tokens account; `checking-delivery`: reading what the bridge delivered before the
 * deposit spends it; `confirming`: the transaction is sent and awaits its receipt; `settling`: the
 * money moved and the balances are being refreshed.
 */
export type TransferPhase =
    | 'preparing'
    | 'signing'
    | 'submitting'
    | 'bridging'
    | 'checking-delivery'
    | 'confirming'
    | 'settling';

export type TransferProgressReporter = (phase: TransferPhase) => void;

/**
 * A transfer withdraws to the Tokens account, deposits from it, does one after the other, or moves
 * the funds straight to the other account (`direct`).
 */
export type TransferLegKind = 'withdraw' | 'deposit' | 'direct';

/** The leg a transfer starts with: a direct route, out of the hub a deposit, otherwise a withdraw. */
export function resolveFirstTransferLeg(from: PortfolioAccount, to: PortfolioAccount | null = null): TransferLegKind {
    if (getDirectTransferLeg(from, to)) return 'direct';
    return getTransferAccountDescriptor(from).isHub ? 'deposit' : 'withdraw';
}
