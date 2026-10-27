import type { NetworkType } from '@dimensiondev/enums';

import { multichainTokenKey } from '#/helpers/send/multichainTokenKeys.js';
import type { Token } from '#/providers/types/Transfer.js';

/** One row of the Send "Select Token" list: an asset merged across chains. */
export interface AggregatedSendToken {
    symbol: string;
    name: string;
    logoUrl: string;
    networkType: NetworkType;
    /** Chain variants of the asset; >1 renders the Multichain tag, 1 the chain badge. */
    variants: Token[];
    /** Holdings summed across the variants, shown by the tokens account list. */
    amount: number;
    usdValue: number;
}

/** Token identity of a row in progress: enough to match and render it later. */
export interface SendDraftToken {
    symbol: string;
    name: string;
    logoUrl: string;
    networkType: NetworkType;
    /** Chain variants of the picked row; carried so rows outside `useSendAccountTokens` (perps search results) survive the network step. */
    variants?: Token[];
}

/**
 * Merges the account's per-chain assets into one row per asset (Figma
 * 2290:5048): "USDC" appears once with its total balance, and the Multichain
 * tag / chain badge tells whether it spans several networks. Grouping follows
 * `multichainTokenKey`, so EVM and Solana variants of a symbol stay apart.
 */
export function aggregateSendTokens(tokens: Token[]): AggregatedSendToken[] {
    const byKey = new Map<string, AggregatedSendToken>();
    for (const token of tokens) {
        const key = multichainTokenKey(token);
        const existing = byKey.get(key);
        if (existing) {
            existing.variants.push(token);
            existing.amount += token.amount;
            existing.usdValue += token.usdValue;
            continue;
        }
        byKey.set(key, {
            symbol: token.symbol,
            name: token.name,
            logoUrl: token.logoUrl,
            networkType: token.networkType,
            variants: [token],
            amount: token.amount,
            usdValue: token.usdValue,
        });
    }

    return [...byKey.values()].sort((a, b) => b.usdValue - a.usdValue);
}
