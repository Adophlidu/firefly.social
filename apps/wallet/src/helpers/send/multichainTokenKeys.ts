import type { NetworkType } from '@dimensiondev/enums';

/** Fields the multichain grouping reasons about (the send list's Token shape). */
export interface MultichainTokenLike {
    /** Unused by the key; optional so in-progress drafts can be matched. */
    chainId?: number;
    symbol: string;
    networkType?: NetworkType;
}

/** Grouping key: same symbol under the same network family is one asset. */
export function multichainTokenKey(token: MultichainTokenLike): string {
    return `${token.networkType ?? 'unknown'}:${token.symbol.toUpperCase()}`;
}

/**
 * Keys of assets that live on more than one chain (e.g. USDC on Ethereum and
 * Base) — their send-list rows carry the Multichain tag (FW-8185).
 */
export function resolveMultichainTokenKeys(tokens: readonly MultichainTokenLike[]): Set<string> {
    const chainsByKey = new Map<string, Set<number | undefined>>();
    for (const token of tokens) {
        const key = multichainTokenKey(token);
        const chains = chainsByKey.get(key) ?? new Set<number | undefined>();
        chains.add(token.chainId);
        chainsByKey.set(key, chains);
    }

    return new Set([...chainsByKey.entries()].filter(([, chains]) => chains.size > 1).map(([key]) => key));
}
