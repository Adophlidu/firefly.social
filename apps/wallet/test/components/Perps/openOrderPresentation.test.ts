import { describe, expect, it } from 'vitest';

import { isClosePositionOpenOrder } from '#/components/Perps/openOrderPresentation.js';

describe('isClosePositionOpenOrder', () => {
    it('recognizes the zero-size sentinel for a full-position TP/SL order', () => {
        expect(isClosePositionOpenOrder({ isPositionTpsl: true, sz: '0' })).toBe(true);
    });

    it('keeps fixed-size TP/SL and regular orders numeric', () => {
        expect(isClosePositionOpenOrder({ isPositionTpsl: true, sz: '0.25' })).toBe(false);
        expect(isClosePositionOpenOrder({ isPositionTpsl: false, sz: '0' })).toBe(false);
    });
});
