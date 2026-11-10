import { describe, expect, it } from 'vitest';

import { resolveFirstTransferLeg } from '#/helpers/transfer/progress.js';

describe('resolveFirstTransferLeg', () => {
    it('deposits out of the hub and withdraws from every other account', () => {
        expect(resolveFirstTransferLeg('tokens')).toBe('deposit');
        expect(resolveFirstTransferLeg('predictions')).toBe('withdraw');
        expect(resolveFirstTransferLeg('perps')).toBe('withdraw');
    });
});
