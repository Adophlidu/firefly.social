import { describe, expect, it } from 'vitest';

import {
    resolveRenaissQuoteEstimate,
    resolveRenaissQuoteMinReceive,
} from '#/helpers/cards/resolveRenaissQuoteMinReceive.js';

describe('resolveRenaissQuoteMinReceive', () => {
    it('reads minReceiveAmount in the destination decimals', () => {
        expect(
            resolveRenaissQuoteMinReceive({
                toTokenAmount: '9900000',
                minReceiveAmount: '9850000',
                toToken: { decimal: 6 },
            }),
        ).toBe('9.85');
    });

    it('reads the decimals the backend sends as a string', () => {
        const quote = { toTokenAmount: '4990000000000000000', toToken: { decimal: '18' } };
        expect(resolveRenaissQuoteMinReceive({ ...quote, minReceiveAmount: '4950000000000000000' })).toBe('4.95');
        expect(resolveRenaissQuoteEstimate(quote)).toBe('4.99');
    });

    it('ignores unusable decimals', () => {
        expect(resolveRenaissQuoteMinReceive({ toTokenAmount: '9900000', toToken: { decimal: 'x' } }, 6)).toBe('9.9');
    });

    it('falls back to the estimate, then to the given decimals, then to 18', () => {
        expect(resolveRenaissQuoteMinReceive({ toTokenAmount: '9900000' }, 6)).toBe('9.9');
        expect(resolveRenaissQuoteMinReceive({ minReceiveAmount: '4950000000000000000' })).toBe('4.95');
    });

    it('is null without a usable amount', () => {
        expect(resolveRenaissQuoteMinReceive({})).toBeNull();
        expect(resolveRenaissQuoteMinReceive({ minReceiveAmount: '1.5' })).toBeNull();
    });
});

describe('resolveRenaissQuoteEstimate', () => {
    it('reads only toTokenAmount', () => {
        expect(resolveRenaissQuoteEstimate({ toTokenAmount: '9900000', toToken: { decimal: 6 } })).toBe('9.9');
        expect(resolveRenaissQuoteEstimate({ minReceiveAmount: '9850000' }, 6)).toBeNull();
    });
});
