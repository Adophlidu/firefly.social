import { describe, expect, it } from 'vitest';

import { formatChartValue, parseDataChartPayload } from '#/dataChartData.js';

const BASE = {
    kind: 'bar',
    labels: ['Ethereum', 'Solana', 'Base'],
    series: [{ name: 'TVL', values: [62.1, 9.4, 4.2] }],
};

describe('parseDataChartPayload', () => {
    it('keeps a well-formed chart', () => {
        expect(parseDataChartPayload({ ...BASE, title: 'TVL by chain', unit: 'B' })).toEqual({
            ...BASE,
            title: 'TVL by chain',
            unit: 'B',
        });
    });

    it('drops a series whose length does not match the labels', () => {
        const data = parseDataChartPayload({
            ...BASE,
            series: [
                { name: 'short', values: [1, 2] },
                { name: 'ok', values: [1, 2, 3] },
                { name: 'nan', values: [1, Number.NaN, 3] },
                { name: 'string', values: [1, '2', 3] },
            ],
        });
        expect(data?.series.map((item) => item.name)).toEqual(['ok']);
    });

    it('caps the chart at four series', () => {
        const series = Array.from({ length: 6 }, (_, index) => ({ name: `s${index}`, values: [1, 2, 3] }));
        expect(parseDataChartPayload({ ...BASE, series })?.series).toHaveLength(4);
    });

    it('reads numeric labels as text', () => {
        expect(parseDataChartPayload({ ...BASE, labels: [2024, 2025, 2026] })?.labels).toEqual([
            '2024',
            '2025',
            '2026',
        ]);
    });

    it('returns null for an unknown kind, too few labels or no usable series', () => {
        expect(parseDataChartPayload({ ...BASE, kind: 'pie' })).toBeNull();
        expect(parseDataChartPayload({ ...BASE, labels: ['one'], series: [{ name: 'a', values: [1] }] })).toBeNull();
        expect(parseDataChartPayload({ ...BASE, series: [] })).toBeNull();
    });
});

describe('formatChartValue', () => {
    it('places the unit', () => {
        expect(formatChartValue(1234.5, '$')).toBe('$1,234.5');
        expect(formatChartValue(-12, '$')).toBe('-$12');
        expect(formatChartValue(12.345, '%')).toBe('12.35%');
        expect(formatChartValue(3, 'ETH')).toBe('3 ETH');
        expect(formatChartValue(3, undefined)).toBe('3');
    });

    it('compacts axis ticks', () => {
        expect(formatChartValue(1_250_000, '$', true)).toBe('$1.3M');
    });
});
