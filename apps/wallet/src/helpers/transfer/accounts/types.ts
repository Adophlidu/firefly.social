import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import type { SwapToken } from '#/providers/swap/types.js';

/** An EVM token as the Tokens account (the embedded wallet, the "EOA") holds it. */
export interface TransferTokenRef {
    chainId: number;
    address: string;
    symbol: string;
    decimals: number;
}

/** Whether a Transfer amount is typed in USD or in the source token's units. */
export type TransferAmountMode = 'usd' | 'token';

/**
 * How one leg ended. `pending`: still settling past the poll deadline; `delayed`: a bridge reported a
 * delay and the funds are on their way to the Tokens account; `handed-off`: the fund hook owns the
 * rest of the leg (its toasts, its navigation and its errors), so the executor stops there.
 */
type LegStatus = 'success' | 'pending' | 'delayed' | 'handed-off';

export interface LegResult {
    status: LegStatus;
}

/**
 * Where a leg sits in a transfer. `single`: a hub leg on its own, settled the account's usual way;
 * `composite-a`: the withdraw of a composite, quiet (no navigation, no success toast) and awaited;
 * `composite-b`: the deposit of a composite, awaited (the fund hook still toasts as usual).
 */
export type LegRole = 'single' | 'composite-a' | 'composite-b';

interface WithdrawToEoaParams {
    amount: string;
    /** The token the EOA should receive; the account's default when left out. */
    destination?: TransferTokenRef;
    role: LegRole;
}

interface DepositFromEoaParams {
    amount: string;
    /** The EOA token to spend; the existing fund hooks still bind theirs when they mount, so it is ignored. */
    token?: SwapToken | TransferTokenRef;
    role: LegRole;
    /** A handed-off single deposit runs this on the fund hook's success (it remembers the Tokens pick). */
    onSuccess?: () => void;
    /** Composite leg B: what `readDepositBaseline` returned before leg A ran. */
    baseline?: bigint;
}

/**
 * The runtime primitives of a non-hub account. A failing leg rejects; on a `single` leg the account
 * has already told the user why.
 */
export interface TransferAccountLegs {
    withdrawToEoa?(params: WithdrawToEoaParams): Promise<LegResult>;
    depositFromEoa?(params: DepositFromEoaParams): Promise<LegResult>;
    /** Composite destination: the EOA funding-token balance before leg A, so leg B spends only what leg A delivered. */
    readDepositBaseline?(): Promise<bigint>;
    isPending: boolean;
}

/**
 * The pure half of a Transfer account: what the route rules, minimums and amount mode need without
 * React. The runtime half lives in `hooks/transfer/accounts/use<Account>TransferAccount`.
 */
export interface TransferAccountDescriptor {
    id: PortfolioAccount;
    /** Picker order. */
    order: number;
    /** Tie order of `resolveTransferPair` (the wallets-home default pair). */
    defaultRank: number;
    /** The account's feature flag; geoblocking stays a runtime check. */
    isEnabled(): boolean;
    /** The Tokens account: every other account withdraws to it and deposits from it. */
    isHub?: true;
    canWithdrawToEoa: boolean;
    canDepositFromEoa: boolean;
    /** Whether the account takes part in a withdraw → deposit leg between two non-hub accounts. */
    joinsCompositeLegs: boolean;
    /** USD floors: `asSource` for what leaves the account, `asDestination` for what arrives in it. */
    minUsd: { asSource: number; asDestination: number };
    amountMode: {
        asSource: TransferAmountMode;
        /** The amount mode of a Tokens → this account leg; unused by the hub itself. */
        asDestinationFromHub: TransferAmountMode;
    };
    /** What leg B of a composite into this account spends from the EOA. */
    eoaFundingToken?: TransferTokenRef;
    /** The Tokens account's default-token chain when this account is the destination. */
    preferredSourceChainId?: number;
    /** `none`: no fee endpoint yet (shown as "-"); `quote`: previewed per amount; `free`: the backend pays. */
    feeKind: 'free' | 'quote' | 'none';
    /** One-hop routes to another account that skip the EOA (none yet). */
    directLegs?: Partial<Record<PortfolioAccount, true>>;
}
