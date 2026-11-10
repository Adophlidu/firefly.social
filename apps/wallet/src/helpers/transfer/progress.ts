import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { getTransferAccountDescriptor } from '#/helpers/transfer/accounts/registry.js';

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

/** A transfer withdraws to the Tokens account, deposits from it, or does one after the other. */
export type TransferLegKind = 'withdraw' | 'deposit';

/** The leg a transfer starts with: out of the hub it deposits, otherwise it withdraws. */
export function resolveFirstTransferLeg(from: PortfolioAccount): TransferLegKind {
    return getTransferAccountDescriptor(from).isHub ? 'deposit' : 'withdraw';
}
