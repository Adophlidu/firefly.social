/** Token shape the default-token rule reasons about (SwapToken / Token subsets). */
export interface TransferTokenCandidate {
    id: string;
    chainId: number;
    symbol: string;
    /** USD value of the holder's balance; missing or unreadable counts as 0. */
    usdValue?: number | string;
}

/** Last token the user transferred on a pair, from `transferTokenAtom`. */
export interface RememberedTransferToken {
    tokenId: string;
    chainId: number;
}

const STABLECOIN_SYMBOLS = new Set(['USDC', 'USDC.E', 'USDT', 'USDT0', 'DAI']);

export function isStablecoinSymbol(symbol: string): boolean {
    return STABLECOIN_SYMBOLS.has(symbol.toUpperCase());
}

function sameToken(candidate: TransferTokenCandidate, remembered: RememberedTransferToken): boolean {
    return candidate.chainId === remembered.chainId && candidate.id.toLowerCase() === remembered.tokenId.toLowerCase();
}

function usdOf(candidate: TransferTokenCandidate): number {
    const value = Number(candidate.usdValue ?? 0);
    return Number.isFinite(value) ? value : 0;
}

/**
 * Default token for a transfer pair (FW-8185):
 * 1. `lockedToken` wins outright — Perps→Token is always Arbitrum USDC.
 * 2. The remembered pick survives only while it is still among the candidates.
 * 3. Else the highest-USD stablecoin, else the highest-USD token, else the first.
 * `preferredChainId` restricts the pool first (Token→Perps transfers from Arbitrum),
 * falling back to all candidates when the preferred chain holds none.
 */
export function resolveTransferDefaultToken({
    remembered,
    candidates,
    preferredChainId,
    lockedToken,
}: {
    remembered?: RememberedTransferToken | null;
    candidates: readonly TransferTokenCandidate[];
    preferredChainId?: number;
    lockedToken?: TransferTokenCandidate;
}): TransferTokenCandidate | null {
    if (lockedToken) return lockedToken;
    if (!candidates.length) return null;

    const onPreferredChain = preferredChainId
        ? candidates.filter((candidate) => candidate.chainId === preferredChainId)
        : [];
    const pool = onPreferredChain.length ? onPreferredChain : candidates;

    if (remembered) {
        const match = pool.find((candidate) => sameToken(candidate, remembered));
        if (match) return match;
    }

    const highestUsd = [...pool].sort((a, b) => usdOf(b) - usdOf(a));
    return highestUsd.find((candidate) => isStablecoinSymbol(candidate.symbol)) ?? highestUsd[0];
}
