import { describe, expect, it } from 'vitest';

import { resolvePositionTpslSubmission } from '#/components/Perps/resolvePositionTpslSubmission.js';

const szDecimals = 5;
const tp = { oid: 11, triggerPx: '83279' };
const sl = { oid: 12, triggerPx: '82790' };

describe('resolvePositionTpslSubmission', () => {
    it('places only the sides that have no resting order and a valid price', () => {
        const result = resolvePositionTpslSubmission({
            tp: { existing: undefined, replace: false, price: '84000' },
            sl: { existing: undefined, replace: false, price: '' },
            szDecimals,
        });
        expect(result).toEqual({ tpPrice: '84000', slPrice: undefined, cancelOrderIds: [], canSubmit: true });
    });

    it('leaves a resting order alone when the drawer was not opened to replace it', () => {
        const result = resolvePositionTpslSubmission({
            tp: { existing: tp, replace: false, price: '84000' },
            sl: { existing: sl, replace: false, price: '' },
            szDecimals,
        });
        expect(result).toEqual({ tpPrice: undefined, slPrice: undefined, cancelOrderIds: [], canSubmit: false });
    });

    it('cancels and re-places a replaced side at the new price', () => {
        const result = resolvePositionTpslSubmission({
            tp: { existing: tp, replace: true, price: '84000' },
            sl: { existing: sl, replace: false, price: '' },
            szDecimals,
        });
        expect(result).toEqual({ tpPrice: '84000', slPrice: undefined, cancelOrderIds: [11], canSubmit: true });
    });

    it('treats an unchanged replacement price as no change', () => {
        const result = resolvePositionTpslSubmission({
            tp: { existing: tp, replace: true, price: '83279.0' },
            sl: { existing: sl, replace: true, price: '82000' },
            szDecimals,
        });
        expect(result).toEqual({ tpPrice: undefined, slPrice: '82000', cancelOrderIds: [12], canSubmit: true });
    });

    it('does not cancel a replaced side when its new price is invalid or cleared', () => {
        const result = resolvePositionTpslSubmission({
            tp: { existing: tp, replace: true, price: '' },
            sl: { existing: sl, replace: true, price: 'abc' },
            szDecimals,
        });
        expect(result).toEqual({ tpPrice: undefined, slPrice: undefined, cancelOrderIds: [], canSubmit: false });
    });
});
