import { describe, expect, it } from 'vitest';

import { resolveTransferMinUsd } from '#/helpers/transfer/minAmounts.js';

describe('resolveTransferMinUsd', () => {
    it('applies the Predictions rule to both directions', () => {
        expect(resolveTransferMinUsd({ from: 'tokens', to: 'predictions' })).toBe(3);
        expect(resolveTransferMinUsd({ from: 'predictions', to: 'tokens' })).toBe(3);
    });

    it('applies the Perps rule to both directions', () => {
        expect(resolveTransferMinUsd({ from: 'tokens', to: 'perps' })).toBe(1);
        expect(resolveTransferMinUsd({ from: 'perps', to: 'tokens' })).toBe(1);
    });

    it('uses the stricter side when Predictions and Perps are both involved', () => {
        expect(resolveTransferMinUsd({ from: 'predictions', to: 'perps' })).toBe(3);
        expect(resolveTransferMinUsd({ from: 'perps', to: 'predictions' })).toBe(3);
    });

    it('has no to-side rule while the destination is unchosen', () => {
        expect(resolveTransferMinUsd({ from: 'tokens', to: null })).toBe(0);
        // The from-side rule still applies; submit is blocked by `destination-required` first.
        expect(resolveTransferMinUsd({ from: 'predictions', to: null })).toBe(3);
    });
});
