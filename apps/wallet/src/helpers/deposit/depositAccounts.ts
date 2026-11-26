import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import type { DepositAllSupportedTokensChain } from '#/providers/types/Firefly.js';

/**
 * Accounts funded through the shared deposit-whitelist QR flow (FW-8386):
 * predictions and perps draw from the Polymarket whitelist, each narrowed to
 * the chain families its deposit address covers. Tokens has its own method
 * page instead.
 */
export type WhitelistDepositAccount = 'predictions' | 'perps';

export function isWhitelistDepositAccount(account: PortfolioAccount): account is WhitelistDepositAccount {
    return account === 'predictions' || account === 'perps';
}

/** How an account consumes the deposit whitelist: which chains it lists, and its minimum. */
export interface WhitelistDepositPolicy {
    /** Chain families the account's deposit address covers. */
    chainTypes: ReadonlyArray<DepositAllSupportedTokensChain['chain_type']>;
    /** Minimum deposit in USD on `chain` (null while the chain is unresolved). */
    minUsd(chain: DepositAllSupportedTokensChain | null): number;
}

export function getWhitelistDepositPolicy(account: WhitelistDepositAccount): WhitelistDepositPolicy;
export function getWhitelistDepositPolicy(account: PortfolioAccount): WhitelistDepositPolicy | null;
/**
 * Predictions deposits onto its bridge addresses (every family the whitelist
 * offers, chain-level minimum with the $3 fallback); perps onto the Privy
 * embedded wallet (EVM + Solana — it has no Tron address, $1 minimum).
 * Tokens returns null.
 */
export function getWhitelistDepositPolicy(account: PortfolioAccount): WhitelistDepositPolicy | null {
    switch (account) {
        case 'predictions':
            return {
                chainTypes: ['evm', 'svm', 'tron'],
                minUsd: (chain) => chain?.min_checkout_usd ?? 3,
            };
        case 'perps':
            return { chainTypes: ['evm', 'svm'], minUsd: () => 1 };
    }

    return null;
}

/**
 * Whitelist chains narrowed to the account's chain families. Filter BEFORE
 * aggregating, so a token whose every chain was dropped (e.g. a Tron-only token
 * for perps) vanishes from Select Token instead of surviving as a dead row.
 */
export function filterWhitelistDepositChains(
    account: WhitelistDepositAccount,
    chains: DepositAllSupportedTokensChain[],
): DepositAllSupportedTokensChain[] {
    const { chainTypes } = getWhitelistDepositPolicy(account);
    return chains.filter((chain) => chainTypes.includes(chain.chain_type));
}
