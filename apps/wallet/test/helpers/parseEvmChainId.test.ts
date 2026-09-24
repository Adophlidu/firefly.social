import { describe, expect, it } from 'vitest';

import { isChainIdMismatch, parseEvmChainId } from '#/helpers/evm/parseEvmChainId.js';

describe('parseEvmChainId', () => {
    it('accepts numbers, bigints, decimal strings and hex strings', () => {
        expect(parseEvmChainId(137)).toBe(137);
        expect(parseEvmChainId(137n)).toBe(137);
        expect(parseEvmChainId('137')).toBe(137);
        expect(parseEvmChainId('0x89')).toBe(137);
        expect(parseEvmChainId(' 0x89 ')).toBe(137);
    });

    it('returns undefined for missing or malformed values', () => {
        expect(parseEvmChainId(undefined)).toBeUndefined();
        expect(parseEvmChainId(null)).toBeUndefined();
        expect(parseEvmChainId('')).toBeUndefined();
        expect(parseEvmChainId('0x')).toBeUndefined();
        expect(parseEvmChainId('polygon')).toBeUndefined();
        expect(parseEvmChainId(0)).toBeUndefined();
        expect(parseEvmChainId(-1)).toBeUndefined();
        expect(parseEvmChainId(1.5)).toBeUndefined();
        expect(parseEvmChainId({ chainId: 1 })).toBeUndefined();
    });
});

describe('isChainIdMismatch', () => {
    it('is false when the request names no chain', () => {
        expect(isChainIdMismatch(undefined, 1)).toBe(false);
        expect(isChainIdMismatch('garbage', 1)).toBe(false);
    });

    it('is false when the request names the active chain in any encoding', () => {
        expect(isChainIdMismatch('0x1', 1)).toBe(false);
        expect(isChainIdMismatch('1', 1)).toBe(false);
        expect(isChainIdMismatch(1, 1)).toBe(false);
    });

    it('is true when the request names another chain', () => {
        expect(isChainIdMismatch('0x89', 1)).toBe(true);
        expect(isChainIdMismatch(137, 1)).toBe(true);
    });
});
