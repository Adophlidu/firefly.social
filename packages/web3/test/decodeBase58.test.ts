import { describe, expect, it } from 'vitest';

import { decodeBase58 } from '#/utils/decodeBase58.js';

describe('decodeBase58', () => {
    it('decodes an empty string to an empty array', () => {
        expect(decodeBase58('')).toEqual(new Uint8Array());
    });

    it('decodes single digits', () => {
        expect(decodeBase58('2')).toEqual(new Uint8Array([1]));
        expect(decodeBase58('z')).toEqual(new Uint8Array([57]));
        expect(decodeBase58('21')).toEqual(new Uint8Array([58]));
    });

    it('keeps leading "1"s as zero bytes', () => {
        expect(decodeBase58('1')).toEqual(new Uint8Array([0]));
        expect(decodeBase58('112')).toEqual(new Uint8Array([0, 0, 1]));
    });

    it('decodes a known vector', () => {
        expect(new TextDecoder().decode(decodeBase58('StV1DL6CwTryKyV')!)).toBe('hello world');
    });

    it('decodes a Solana public key to 32 bytes', () => {
        expect(decodeBase58('So11111111111111111111111111111111111111112')).toHaveLength(32);
        expect(decodeBase58('11111111111111111111111111111111')).toEqual(new Uint8Array(32));
    });

    it.each(['0', 'O', 'I', 'l', 'abc!', 'with space'])('returns null for non-base58 input %j', (value) => {
        expect(decodeBase58(value)).toBeNull();
    });
});
