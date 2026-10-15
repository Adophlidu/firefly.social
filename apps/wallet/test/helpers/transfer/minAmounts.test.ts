import { describe, expect, it } from 'vitest';

import { resolveTransferMinUsd } from '#/helpers/transfer/minAmounts.js';

describe('resolveTransferMinUsd', () => {
    it('applies the Predictions rule to both directions', () => {
        expect(resolveTransferMinUsd({ from: 'tokens', to: 'predictions' })).toBe(3);
        expect(resolveTransferMinUsd({ from: 'predictions', to: 'tokens' })).toBe(3);
    });

    it('takes the $5 Hyperliquid floor into Perps and $1 out of it', () => {
        expect(resolveTransferMinUsd({ from: 'tokens', to: 'perps' })).toBe(5);
        expect(resolveTransferMinUsd({ from: 'perps', to: 'tokens' })).toBe(1);
    });

    it('uses the stricter side when Predictions and Perps are both involved', () => {
        expect(resolveTransferMinUsd({ from: 'predictions', to: 'perps' })).toBe(5);
        expect(resolveTransferMinUsd({ from: 'perps', to: 'predictions' })).toBe(3);
    });

    it("raises a composite's minimum by leg A's fee so the delivered amount clears the destination", () => {
        expect(resolveTransferMinUsd({ from: 'predictions', to: 'perps' }, 0.06)).toBe(5.06);
        expect(resolveTransferMinUsd({ from: 'perps', to: 'predictions' }, 1)).toBe(4);
        // Rounded up to whole cents, without float noise pushing an exact cent up.
        expect(resolveTransferMinUsd({ from: 'predictions', to: 'perps' }, 0.061)).toBe(5.07);
        expect(resolveTransferMinUsd({ from: 'predictions', to: 'perps' }, 0.07)).toBe(5.07);
    });

    it('ignores the fee on hub legs', () => {
        expect(resolveTransferMinUsd({ from: 'tokens', to: 'perps' }, 0.5)).toBe(5);
        expect(resolveTransferMinUsd({ from: 'perps', to: 'tokens' }, 1)).toBe(1);
    });

    it('has no to-side rule while the destination is unchosen', () => {
        expect(resolveTransferMinUsd({ from: 'tokens', to: null })).toBe(0);
        // The from-side rule still applies; submit is blocked by `destination-required` first.
        expect(resolveTransferMinUsd({ from: 'predictions', to: null })).toBe(3);
    });
});
