import { NetworkType } from '@dimensiondev/enums';
import bs58 from 'bs58';

import { safeUnreachable } from '#/unreachable.js';

// Matches viem's isHash (>= 2.56.2): a 0x-prefixed hex string of exactly 32 bytes
// — 64 hex characters after the prefix.
function isHash(hash: string) {
    return /^0x[0-9a-fA-F]{64}$/.test(hash);
}

function isValidSignature(signature: string) {
    try {
        const result = bs58.decode(signature);
        return result.length === 64;
    } catch {
        return false;
    }
}

/**
 * Hash for evm; Signature for solana
 * ! only check format, not verify the tx
 */
export function isValidTxId(txId: string, networkType?: NetworkType) {
    if (!networkType) return isHash(txId) || isValidSignature(txId);

    switch (networkType) {
        case NetworkType.Ethereum:
            return isHash(txId);
        case NetworkType.Solana:
            return isValidSignature(txId);
        default:
            safeUnreachable(networkType);
            return false;
    }
}
