import { describe, expect, it } from 'vitest';

import { transferSearchSchema } from '#/helpers/transfer/transferSearch.js';

describe('transferSearchSchema', () => {
    it('parses the Cards page link', () => {
        expect(transferSearchSchema.parse({ from: 'cards', to: 'tokens' })).toEqual({ from: 'cards', to: 'tokens' });
    });

    it('accepts cards on either side', () => {
        expect(transferSearchSchema.parse({ from: 'tokens', to: 'cards' })).toEqual({ from: 'tokens', to: 'cards' });
    });

    it('drops the retired lock param', () => {
        expect(transferSearchSchema.parse({ from: 'cards', to: 'tokens', lock: 'from' })).toEqual({
            from: 'cards',
            to: 'tokens',
        });
    });

    it('parses the Cards anchor', () => {
        expect(transferSearchSchema.parse({ from: 'cards', to: 'tokens', anchor: 'cards' })).toEqual({
            from: 'cards',
            to: 'tokens',
            anchor: 'cards',
        });
    });

    it('rejects an anchor outside the anchorable accounts', () => {
        expect(transferSearchSchema.safeParse({ from: 'tokens', anchor: 'perps' }).success).toBe(false);
    });

    it('coerces the chain id from the select-token roundtrip', () => {
        expect(transferSearchSchema.parse({ from: 'tokens', address: '0xabc', chainId: '56' }).chainId).toBe(56);
    });
});
