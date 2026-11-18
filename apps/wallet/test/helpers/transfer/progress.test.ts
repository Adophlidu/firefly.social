import { describe, expect, it } from 'vitest';

import { resolveFirstTransferLeg } from '#/helpers/transfer/progress.js';

describe('resolveFirstTransferLeg', () => {
    it('deposits out of the hub and withdraws from every other account', () => {
        expect(resolveFirstTransferLeg('tokens')).toBe('deposit');
        expect(resolveFirstTransferLeg('predictions')).toBe('withdraw');
        expect(resolveFirstTransferLeg('perps')).toBe('withdraw');
        expect(resolveFirstTransferLeg('predictions', 'tokens')).toBe('withdraw');
        expect(resolveFirstTransferLeg('tokens', 'perps')).toBe('deposit');
    });

    it('runs a direct route between Predictions and Perps', () => {
        expect(resolveFirstTransferLeg('predictions', 'perps')).toBe('direct');
        expect(resolveFirstTransferLeg('perps', 'predictions')).toBe('direct');
    });
});
