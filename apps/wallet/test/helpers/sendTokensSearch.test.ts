import { describe, expect, it } from 'vitest';

import { isValidSendAmount, sendTokensSearchSchema } from '#/helpers/sendTokensSearch';

const EVM_ADDRESS = '0x000000000000000000000000000000000000dEaD';
const SOLANA_ADDRESS = 'So11111111111111111111111111111111111111112';

describe('isValidSendAmount', () => {
    it('accepts positive decimals', () => {
        expect(isValidSendAmount('1')).toBe(true);
        expect(isValidSendAmount('0.5')).toBe(true);
        expect(isValidSendAmount('1234.000001')).toBe(true);
    });

    it('rejects zero, negatives, exponents and junk', () => {
        expect(isValidSendAmount('0')).toBe(false);
        expect(isValidSendAmount('0.0')).toBe(false);
        expect(isValidSendAmount('-1')).toBe(false);
        expect(isValidSendAmount('1e5')).toBe(false);
        expect(isValidSendAmount('.5')).toBe(false);
        expect(isValidSendAmount('1,000')).toBe(false);
        expect(isValidSendAmount('abc')).toBe(false);
        expect(isValidSendAmount('')).toBe(false);
    });
});

describe('sendTokensSearchSchema', () => {
    it('keeps a valid EVM or Solana recipient and a positive amount', () => {
        expect(sendTokensSearchSchema.parse({ to: EVM_ADDRESS, amount: '1.5' })).toEqual({
            to: EVM_ADDRESS,
            amount: '1.5',
        });
        expect(sendTokensSearchSchema.parse({ to: SOLANA_ADDRESS })).toEqual({ to: SOLANA_ADDRESS });
    });

    it('drops a recipient that is not a wallet address', () => {
        expect(sendTokensSearchSchema.parse({ to: 'vitalik.eth' }).to).toBeUndefined();
        expect(sendTokensSearchSchema.parse({ to: '0x1234' }).to).toBeUndefined();
        expect(sendTokensSearchSchema.parse({ to: '<script>alert(1)</script>' }).to).toBeUndefined();
    });

    it('accepts an amount the router already parsed into a number', () => {
        expect(sendTokensSearchSchema.parse({ amount: 0.01 }).amount).toBe('0.01');
        expect(sendTokensSearchSchema.parse({ amount: 25 }).amount).toBe('25');
        expect(sendTokensSearchSchema.parse({ amount: -5 }).amount).toBeUndefined();
        expect(sendTokensSearchSchema.parse({ amount: Number.NaN }).amount).toBeUndefined();
    });

    it('drops an amount that is not a positive decimal', () => {
        expect(sendTokensSearchSchema.parse({ amount: '-1' }).amount).toBeUndefined();
        expect(sendTokensSearchSchema.parse({ amount: '0' }).amount).toBeUndefined();
        expect(sendTokensSearchSchema.parse({ amount: '1e18' }).amount).toBeUndefined();
    });

    it('drops the invalid field without affecting the others', () => {
        expect(sendTokensSearchSchema.parse({ chain: '1', token: 'eth', to: 'nope', amount: '2' })).toEqual({
            chain: 1,
            token: 'eth',
            amount: '2',
        });
    });
});
