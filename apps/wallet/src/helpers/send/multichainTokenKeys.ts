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
