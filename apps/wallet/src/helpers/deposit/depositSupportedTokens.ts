import { getChainInfo } from '@dimensiondev/web3/chains/getChainInfo';

import type { DepositAllSupportedTokenItem, DepositAllSupportedTokensChain } from '#/providers/types/Firefly.js';

/** One row of the Select Token list: a whitelisted token merged across chains. */
export interface AggregatedDepositToken {
    token_symbol: string;
    token_name: string;
    token_icon: string;
    /** Whitelist entry that opened the group; any member address resolves the same symbol. */
    token_address: string;
    /** Chains the symbol is depositable on; >1 renders the Multichain tag, 1 the chain badge. */
    chain_ids: number[];
    /** Icon override for the single chain (Tron is not in ChainIcon's map). */
    chain_icon?: string;
}

const TRON_CHAIN_INFO = getChainInfo('tron', undefined);

/**
 * Merges the per-chain deposit whitelist (`deposit/supported_tokens/all`) into
 * one row per token symbol: the Select Token list shows "USDC" once, and the
 * Multichain tag / chain badge tells whether it spans several networks.
 */
export function aggregateDepositTokens(chains: DepositAllSupportedTokensChain[]): AggregatedDepositToken[] {
    const bySymbol = new Map<string, AggregatedDepositToken>();
    for (const chain of chains) {
        for (const token of chain.tokens) {
            const key = token.token_symbol.toLowerCase();
            const existing = bySymbol.get(key);
            if (existing) {
                if (!existing.chain_ids.includes(chain.chain_id)) existing.chain_ids.push(chain.chain_id);
                continue;
            }
            bySymbol.set(key, {
                token_symbol: token.token_symbol,
                token_name: token.token_name ?? '',
                token_icon: token.token_icon ?? '',
                token_address: token.token_address,
                chain_ids: [chain.chain_id],
                chain_icon: chain.chain_type === 'tron' ? TRON_CHAIN_INFO?.icon : undefined,
            });
        }
    }

    const tokens = [...bySymbol.values()];
    // A merged row no longer has "its" chain, so only single-chain rows keep a badge.
    for (const token of tokens) if (token.chain_ids.length > 1) token.chain_icon = undefined;

    return tokens;
}

/**
 * The symbol of the picked token (`token` search param) anywhere in the
 * whitelist — the address may come from another chain's variant of it.
 */
export function resolveDepositTokenSymbol(
    chains: DepositAllSupportedTokensChain[],
    tokenAddress: string,
): string | undefined {
    const address = tokenAddress.toLowerCase();
    for (const chain of chains) {
        for (const token of chain.tokens) {
            if (token.token_address.toLowerCase() === address) return token.token_symbol;
        }
    }

    return undefined;
}

/** The whitelist entry for `symbol` on `chain` (symbols are unique per chain in a curated whitelist). */
export function findDepositChainToken(
    chain: DepositAllSupportedTokensChain,
    symbol: string,
): DepositAllSupportedTokenItem | undefined {
    return chain.tokens.find((token) => token.token_symbol.toLowerCase() === symbol.toLowerCase());
}
