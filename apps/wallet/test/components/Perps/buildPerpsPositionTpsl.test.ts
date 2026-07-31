import { describe, expect, it } from 'vitest';

import { buildPerpsPositionTpsl } from '@/components/Perps/buildPerpsPositionTpsl.js';

describe('buildPerpsPositionTpsl', () => {
    it('builds full-size take-profit and stop-loss orders for a long position', () => {
        const request = buildPerpsPositionTpsl({
            asset: 1,
            isLong: true,
            markPrice: '1918',
            positionSize: '0.123456',
            szDecimals: 4,
            tpPrice: '2000',
            slPrice: '1800',
        });

        // ASSERTION (frozen): position protection uses the full absolute position, rounded down to market precision.
        expect(request.grouping).toBe('positionTpsl');
        expect(request.orders).toHaveLength(2);
        expect(request.orders).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    a: 1,
                    b: false,
                    p: '1840',
                    s: '0.1234',
                    r: true,
                    t: { trigger: { isMarket: true, tpsl: 'tp', triggerPx: '2000' } },
                }),
                expect.objectContaining({
                    a: 1,
                    b: false,
                    p: '1656',
                    s: '0.1234',
                    r: true,
                    t: { trigger: { isMarket: true, tpsl: 'sl', triggerPx: '1800' } },
                }),
            ]),
        );
    });

    it('uses the absolute position size and closing buy direction for a short position', () => {
        const request = buildPerpsPositionTpsl({
            asset: 2,
            isLong: false,
            markPrice: '1600',
            positionSize: '-1.239',
            szDecimals: 2,
            tpPrice: '1500',
            slPrice: '1700',
        });

        // ASSERTION (frozen): short protection closes by buying a non-zero, precision-normalized full size.
        expect(request.orders).toEqual([
            expect.objectContaining({
                b: true,
                p: '1620',
                s: '1.23',
                t: { trigger: { isMarket: true, tpsl: 'tp', triggerPx: '1500' } },
            }),
            expect.objectContaining({
                b: true,
                p: '1836',
                s: '1.23',
                t: { trigger: { isMarket: true, tpsl: 'sl', triggerPx: '1700' } },
            }),
        ]);
    });

    it('rejects invalid TP and SL directions for long and short positions', () => {
        expect(() =>
            buildPerpsPositionTpsl({
                asset: 1,
                isLong: true,
                markPrice: '1918',
                positionSize: '0.1',
                szDecimals: 4,
                tpPrice: '1900',
            }),
        ).toThrow('Take profit must be above mark price.');

        expect(() =>
            buildPerpsPositionTpsl({
                asset: 1,
                isLong: false,
                markPrice: '1918',
                positionSize: '-0.1',
                szDecimals: 4,
                slPrice: '1900',
            }),
        ).toThrow('Stop loss must be above mark price.');
    });

    it('removes trailing zeroes from signed trigger prices', () => {
        const request = buildPerpsPositionTpsl({
            asset: 1,
            isLong: true,
            markPrice: '1900',
            positionSize: '0.1000',
            szDecimals: 4,
            tpPrice: '2000.0',
        });

        expect(request.orders[0]).toMatchObject({
            s: '0.1',
            t: { trigger: { triggerPx: '2000' } },
        });
    });
});
