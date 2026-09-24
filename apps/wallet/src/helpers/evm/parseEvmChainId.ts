import { isHex } from 'viem';

function toPositiveSafeInteger(value: number): number | undefined {
    return Number.isSafeInteger(value) && value > 0 ? value : undefined;
}

/**
 * Normalizes a chain id as it appears in RPC payloads (`tx.chainId`, EIP-712
 * `domain.chainId`): a number, a bigint, a decimal string or a 0x-prefixed hex
 * string. Returns undefined for anything else so callers treat it as "not specified".
 */
export function parseEvmChainId(value: unknown): number | undefined {
    if (typeof value === 'bigint') {
        return value > 0n && value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : undefined;
    }
    if (typeof value === 'number') return toPositiveSafeInteger(value);
    if (typeof value !== 'string') return undefined;

    const trimmed = value.trim();
    if (trimmed.length > 2 && isHex(trimmed, { strict: false })) {
        return toPositiveSafeInteger(Number.parseInt(trimmed, 16));
    }
    if (/^\d+$/.test(trimmed)) return toPositiveSafeInteger(Number.parseInt(trimmed, 10));
    return undefined;
}

/** True when the request names a chain and it is not the active one. */
export function isChainIdMismatch(requested: unknown, activeChainId: number): boolean {
    const requestedChainId = parseEvmChainId(requested);
    return requestedChainId !== undefined && requestedChainId !== activeChainId;
}
