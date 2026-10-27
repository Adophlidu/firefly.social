import { describe, expect, it } from 'vitest';

import { isCompositeSendToken } from '#/helpers/send/isCompositeSendToken.js';

describe('isCompositeSendToken', () => {
    it('accepts ERC-20 and SPL tokens', () => {
        expect(isCompositeSendToken({ id: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831' })).toBe(true);
        expect(isCompositeSendToken({ id: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' })).toBe(true);
    });

    it('rejects native tokens in every spelling', () => {
        expect(isCompositeSendToken({ id: '0x0000000000000000000000000000000000000000' })).toBe(false);
        expect(isCompositeSendToken({ id: '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE' })).toBe(false);
        expect(isCompositeSendToken({ id: '11111111111111111111111111111111' })).toBe(false);
    });
});
