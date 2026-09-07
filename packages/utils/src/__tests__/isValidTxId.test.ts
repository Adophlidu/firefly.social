import { NetworkType } from '@dimensiondev/enums';
import bs58 from 'bs58';
import { describe, expect, test } from 'vitest';

import { isValidTxId } from '../isValidTxId';

const VALID_EVM_HASH = `0x${'a'.repeat(64)}`;
const VALID_SOLANA_SIGNATURE = bs58.encode(new Uint8Array(64).fill(1));

describe('isValidTxId', () => {
    test('validates an EVM hash for NetworkType.Ethereum', () => {
        expect(isValidTxId(VALID_EVM_HASH, NetworkType.Ethereum)).toBe(true);
        expect(isValidTxId(VALID_SOLANA_SIGNATURE, NetworkType.Ethereum)).toBe(false);
    });

    test('validates a Solana signature for NetworkType.Solana', () => {
        expect(isValidTxId(VALID_SOLANA_SIGNATURE, NetworkType.Solana)).toBe(true);
        expect(isValidTxId(VALID_EVM_HASH, NetworkType.Solana)).toBe(false);
    });

    test('accepts either format when networkType is omitted', () => {
        expect(isValidTxId(VALID_EVM_HASH)).toBe(true);
        expect(isValidTxId(VALID_SOLANA_SIGNATURE)).toBe(true);
        expect(isValidTxId('not-a-valid-id')).toBe(false);
    });

    test('rejects malformed input', () => {
        expect(isValidTxId('')).toBe(false);
        expect(isValidTxId('0x123')).toBe(false);
    });

    test('matches viem isHash (>= 2.56.2): exactly 64 hex chars, odd lengths rejected', () => {
        expect(isValidTxId(`0x${'a'.repeat(64)}`, NetworkType.Ethereum)).toBe(true);
        expect(isValidTxId(`0x${'a'.repeat(63)}`, NetworkType.Ethereum)).toBe(false);
        expect(isValidTxId(`0x${'a'.repeat(62)}`, NetworkType.Ethereum)).toBe(false);
        expect(isValidTxId(`0x${'a'.repeat(65)}`, NetworkType.Ethereum)).toBe(false);
    });
});
