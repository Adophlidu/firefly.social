import { describe, expect, it } from 'vitest';

import { resolvePolymarketResponse } from '../src/resolvePolymarketResponse.js';

describe('resolvePolymarketResponse', () => {
    it('returns the payload untouched', () => {
        const payload = { history: [{ t: 1, p: 0.5 }] };
        expect(resolvePolymarketResponse(payload)).toBe(payload);
    });

    it('throws the error message', () => {
        expect(() => resolvePolymarketResponse<{ id: string }>({ error: 'market not found' })).toThrow(
            'market not found',
        );
    });
});
