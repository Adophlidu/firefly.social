import { describe, expect, it } from 'vitest';

import {
    computePerpsCloseRoe,
    type PerpsCloseFill,
    summarizePerpsCloseFills,
} from '#/helpers/perps/perpsCloseResult.js';

function fill(overrides: Partial<PerpsCloseFill>): PerpsCloseFill {
    return {
        coin: 'BTC',
        px: '110',
        sz: '1',
        side: 'A',
        time: 1,
        startPosition: '2',
        dir: 'Close Long',
        closedPnl: '10',
        oid: 7,
        ...overrides,
    };
}

describe('summarizePerpsCloseFills', () => {
    it('derives the entry from the realised PnL and averages the exit over the fills', () => {
        const summary = summarizePerpsCloseFills(
            [
                fill({ px: '110', sz: '1', startPosition: '2', closedPnl: '10', time: 1 }),
                fill({ px: '120', sz: '1', startPosition: '1', closedPnl: '20', time: 2 }),
            ],
            { coin: 'BTC', orderIds: [7] },
        );
        expect(summary).toEqual({
            side: 'long',
            closedSize: '2',
            entryPrice: '100',
            exitPrice: '115',
            fullyClosed: true,
        });
    });

    it('reports a partial cut of a short', () => {
        const summary = summarizePerpsCloseFills(
            [fill({ side: 'B', dir: 'Close Short', px: '90', sz: '1', startPosition: '-4', closedPnl: '10' })],
            { coin: 'BTC', orderIds: [7] },
        );
        expect(summary).toMatchObject({ side: 'short', entryPrice: '100', exitPrice: '90', fullyClosed: false });
    });

    it('counts only the closing part of a flip', () => {
        const summary = summarizePerpsCloseFills(
            [fill({ dir: 'Long > Short', sz: '3', startPosition: '1', px: '105', closedPnl: '5' })],
            { coin: 'BTC', orderIds: [7] },
        );
        expect(summary).toMatchObject({ side: 'long', closedSize: '1', entryPrice: '100', fullyClosed: true });
    });

    it('ignores other orders, other coins and opening fills', () => {
        const fills = [
            fill({ oid: 8 }),
            fill({ coin: 'ETH' }),
            fill({ dir: 'Open Long', side: 'B', startPosition: '0', closedPnl: '0' }),
        ];
        expect(summarizePerpsCloseFills(fills, { coin: 'BTC', orderIds: [7] })).toBeNull();
        expect(summarizePerpsCloseFills([], { coin: 'BTC', orderIds: [7] })).toBeNull();
    });
});

describe('computePerpsCloseRoe', () => {
    it('scales the price move by leverage and signs it for the side', () => {
        expect(computePerpsCloseRoe({ side: 'long', entryPrice: 100, exitPrice: 110, leverage: 5 })).toBeCloseTo(50);
        expect(computePerpsCloseRoe({ side: 'short', entryPrice: 100, exitPrice: 110, leverage: 5 })).toBeCloseTo(-50);
        expect(computePerpsCloseRoe({ side: 'long', entryPrice: 100, exitPrice: 90, leverage: 2 })).toBeCloseTo(-20);
    });
});
