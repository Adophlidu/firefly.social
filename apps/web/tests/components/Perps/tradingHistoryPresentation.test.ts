import { describe, expect, it } from 'vitest';

import { buildTradingHistoryFinancials } from '@/components/Perps/tradingHistoryPresentation.js';

describe('trading history financial presentation', () => {
    it('uses the reported realized pnl for a closing fill', () => {
        const result = buildTradingHistoryFinancials({
            px: '77417',
            sz: '0.00046',
            dir: 'Close Long',
            closedPnl: '0.03',
            fee: '0.02',
        });

        expect(result.tradeValue.toFixed(4)).toBe('35.6118');
        expect(result.fee.toFixed(2)).toBe('0.02');
        expect(result.closedPnl?.toFixed(2)).toBe('0.03');
        expect(result.closedPnlPercent?.toFixed(2)).toBe('0.08');
    });

    it.each(['Open Long', 'Open Short'])('omits realized pnl for an %s fill', (dir) => {
        const result = buildTradingHistoryFinancials({
            px: '77350',
            sz: '0.00046',
            dir,
            closedPnl: '0',
            fee: '0.02',
        });

        expect(result.fee.toFixed(2)).toBe('0.02');
        expect(result.closedPnl).toBeNull();
        expect(result.closedPnlPercent).toBeNull();
    });

    it('retains a maker rebate as a negative fee', () => {
        const result = buildTradingHistoryFinancials({
            px: '100',
            sz: '1',
            dir: 'Open Long',
            closedPnl: '0',
            fee: '-0.01',
        });

        expect(result.fee.toFixed(2)).toBe('-0.01');
    });

    it('retains zero realized pnl for a break-even closing fill', () => {
        const result = buildTradingHistoryFinancials({
            px: '100',
            sz: '1',
            dir: 'Close Short',
            closedPnl: '0',
            fee: '0',
        });

        expect(result.closedPnl?.toFixed(2)).toBe('0.00');
        expect(result.closedPnlPercent?.toFixed(2)).toBe('0.00');
    });
});
