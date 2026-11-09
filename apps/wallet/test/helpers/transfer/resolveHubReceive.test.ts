import { describe, expect, it } from 'vitest';

import { resolveHubReceive } from '#/helpers/transfer/resolveHubReceive.js';
import type { CrossChainQuote } from '#/providers/swap/types.js';

function quote(fields: { toAmount?: string; minReceived?: string; symbol?: string }) {
    return {
        toAmount: fields.toAmount ?? '0',
        minReceived: fields.minReceived,
        toToken: { symbol: fields.symbol ?? 'USDC' },
    } as CrossChainQuote;
}

const SWAP = {
    amount: '5',
    debouncedAmount: '5',
    directSymbol: undefined,
    isSwapRoute: true,
    isQuoteLoading: false,
    quote: undefined,
};

describe('resolveHubReceive', () => {
    it('has no estimate without a positive amount', () => {
        for (const amount of ['', '0', '.']) {
            expect(resolveHubReceive({ ...SWAP, amount, directSymbol: 'USDC' })).toBeUndefined();
        }
    });

    it('delivers the typed amount 1:1 on a direct deposit, without waiting for the debounce', () => {
        expect(resolveHubReceive({ ...SWAP, debouncedAmount: '', directSymbol: 'USDC', isSwapRoute: false })).toEqual({
            amount: '5',
            symbol: 'USDC',
        });
    });

    it('has no estimate on a pair that is neither direct nor swapped', () => {
        expect(resolveHubReceive({ ...SWAP, isSwapRoute: false })).toBeUndefined();
    });

    it('is loading while the quote is in flight', () => {
        expect(resolveHubReceive({ ...SWAP, isQuoteLoading: true })).toBe('loading');
    });

    it('is loading while the quote still belongs to an older amount', () => {
        expect(
            resolveHubReceive({ ...SWAP, amount: '50', quote: quote({ toAmount: '4.9', minReceived: '4.8' }) }),
        ).toBe('loading');
    });

    it("uses the quote's guaranteed minimum over its expected amount", () => {
        expect(resolveHubReceive({ ...SWAP, quote: quote({ toAmount: '5.02', minReceived: '4.97' }) })).toEqual({
            amount: '4.97',
            symbol: 'USDC',
        });
    });

    it('falls back to the expected amount when the quote has no minimum', () => {
        expect(resolveHubReceive({ ...SWAP, quote: quote({ toAmount: '5.02' }) })).toEqual({
            amount: '5.02',
            symbol: 'USDC',
        });
    });

    it('has no usable estimate from a failed or empty quote', () => {
        expect(resolveHubReceive({ ...SWAP, quote: null })).toBeNull();
        expect(resolveHubReceive({ ...SWAP, quote: undefined })).toBeNull();
        expect(resolveHubReceive({ ...SWAP, quote: quote({ toAmount: '0', minReceived: '0.00000000' }) })).toBeNull();
    });

    it('rejects a quote that does not name the delivered token, whose amount is misread', () => {
        expect(
            resolveHubReceive({ ...SWAP, quote: quote({ toAmount: '5', minReceived: '5', symbol: '' }) }),
        ).toBeNull();
    });
});
