import { describe, expect, it, vi } from 'vitest';

import { getDirectTransferLeg, isCompositeTransferLeg } from '#/helpers/transfer/accounts/registry.js';
import { resolveTransferMinUsd } from '#/helpers/transfer/minAmounts.js';

vi.mock('#/helpers/transfer/accounts/registry.js', async (importOriginal) => {
    const actual = await importOriginal<typeof import('#/helpers/transfer/accounts/registry.js')>();
    return {
        ...actual,
        getDirectTransferLeg: vi.fn(actual.getDirectTransferLeg),
        isCompositeTransferLeg: vi.fn(actual.isCompositeTransferLeg),
    };
});

describe('resolveTransferMinUsd', () => {
    it('applies the Predictions rule to both directions', () => {
        expect(resolveTransferMinUsd({ from: 'tokens', to: 'predictions' })).toBe(3);
        expect(resolveTransferMinUsd({ from: 'predictions', to: 'tokens' })).toBe(3);
    });

    it('takes the $5 Hyperliquid floor into Perps and $1 out of it', () => {
        expect(resolveTransferMinUsd({ from: 'tokens', to: 'perps' })).toBe(5);
        expect(resolveTransferMinUsd({ from: 'perps', to: 'tokens' })).toBe(1);
    });

    it('takes the $2 floor of the direct route between Predictions and Perps, whatever the fee', () => {
        expect(resolveTransferMinUsd({ from: 'predictions', to: 'perps' })).toBe(2);
        expect(resolveTransferMinUsd({ from: 'perps', to: 'predictions' })).toBe(2);
        expect(resolveTransferMinUsd({ from: 'predictions', to: 'perps' }, 0.5)).toBe(2);
    });

    it('applies the $1 Cards rule to both directions', () => {
        expect(resolveTransferMinUsd({ from: 'cards', to: 'tokens' })).toBe(1);
        expect(resolveTransferMinUsd({ from: 'tokens', to: 'cards' })).toBe(1);
        expect(resolveTransferMinUsd({ from: 'cards', to: null })).toBe(1);
    });

    // No pair runs through the EOA today; this switches the direct route off to keep the composite rule covered.
    it("raises a composite's minimum by leg A's fee so the delivered amount clears the destination", () => {
        vi.mocked(getDirectTransferLeg).mockReturnValue(undefined);
        vi.mocked(isCompositeTransferLeg).mockReturnValue(true);
        try {
            // The stricter side of the two accounts, raised by the fee.
            expect(resolveTransferMinUsd({ from: 'predictions', to: 'perps' })).toBe(5);
            expect(resolveTransferMinUsd({ from: 'predictions', to: 'perps' }, 0.06)).toBe(5.06);
            expect(resolveTransferMinUsd({ from: 'perps', to: 'predictions' }, 1)).toBe(4);
            // Rounded up to whole cents, without float noise pushing an exact cent up.
            expect(resolveTransferMinUsd({ from: 'predictions', to: 'perps' }, 0.061)).toBe(5.07);
            expect(resolveTransferMinUsd({ from: 'predictions', to: 'perps' }, 0.07)).toBe(5.07);
        } finally {
            vi.mocked(getDirectTransferLeg).mockRestore();
            vi.mocked(isCompositeTransferLeg).mockRestore();
        }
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
