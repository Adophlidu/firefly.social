import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';

/** An EVM token as the Tokens account (the embedded wallet, the "EOA") holds it. */
export interface TransferTokenRef {
    chainId: number;
    address: string;
    symbol: string;
    decimals: number;
}

/** Floor of the direct Predictions ↔ Perps legs, both ways; the backend rejects a Predictions withdraw to Hypercore below it. */
export const DIRECT_PREDICTIONS_PERPS_MIN_USD = 2;

/** Whether a Transfer amount is typed in USD or in the source token's units. */
export type TransferAmountMode = 'usd' | 'token';

/**
 * How one leg ended. `pending`: still settling past the poll deadline; `delayed`: a bridge reported a
 * delay and the funds are on their way to the Tokens account.
 */
type LegStatus = 'success' | 'pending' | 'delayed';

export interface LegResult {
    status: LegStatus;
    /** The leg's transaction or request hash, when it has one. */
    hash?: string;
    /**
     * What the leg delivered at least, in human units of its destination token, when the account
     * knows it (a Relay quote's minimum).
     */
    received?: string;
    /**
     * What a transfer made of this leg alone tells the user once it succeeded; left out, and on a
     * composite, the caller's own completion message.
     */
    successMessage?: string;
}

interface WithdrawToEoaParams {
    /** What this leg withdraws, in USD. */
    amount: string;
    /**
     * The token the EOA should receive; the account's default when left out. Predictions withdraws
     * the whitelist entry its form resolved, which the form locks to this token on a composite.
     */
    destination?: TransferTokenRef;
}

interface DepositFromEoaParams {
    /**
     * What this leg deposits, in units of the EOA token it spends. That token is bound when the
     * account's hook renders (the Tokens pick, or the account's `eoaFundingToken` on a composite).
     */
    amount: string;
    /**
     * Composite leg B: what `readDepositBaseline` returned before leg A ran. Given one, the leg
     * spends only what arrived since, capped at `amount`.
     */
    baseline?: bigint;
}

/**
 * The runtime primitives of a non-hub account. Every leg is awaited by its caller (the Transfer
 * executor, or Send for a withdraw). A failing leg rejects after telling the user why. A leg that
 * resolves has refreshed the balances and left the rest to its caller, which owns the success
 * toast, the progress toast and where the user lands; only a `delayed` leg has already said so.
 */
export interface TransferAccountLegs {
    withdrawToEoa?(params: WithdrawToEoaParams): Promise<LegResult>;
    depositFromEoa?(params: DepositFromEoaParams): Promise<LegResult>;
    /** Composite destination: the EOA funding-token balance before leg A, so leg B spends only what leg A delivered. */
    readDepositBaseline?(): Promise<bigint>;
    /** A direct leg (the descriptor's `directLegs`): moves `amount` USD straight into `to`, skipping the EOA. */
    transferDirect?(params: { amount: string; to: PortfolioAccount }): Promise<LegResult>;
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
    /**
     * The default pairs (`resolveTransferPair`) keep this account opposite the hub: its composites are
     * offered only when the user picks them.
     */
    defaultsToHub?: true;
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
    /** A Tokens → this account leg spends EVM tokens only (no Solana broadcaster for its deposit yet). */
    evmSourceOnly?: true;
    /** `none`: no fee endpoint yet (shown as "-"); `quote`: previewed per amount; `free`: the backend pays. */
    feeKind: 'free' | 'quote' | 'none';
    /**
     * One-hop routes to another account that skip the EOA, each with its own USD floor on what
     * leaves; they replace the account's `minUsd` and the composite through the Tokens account.
     */
    directLegs?: Partial<Record<PortfolioAccount, { minUsd: number }>>;
}
