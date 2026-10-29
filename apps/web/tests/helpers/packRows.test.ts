import { describe, expect, it } from 'vitest';

import { packRows } from '#/helpers/packRows.js';

function rowWidths(rows: number[][], widths: number[], gap: number) {
    return rows.map((row) => row.reduce((sum, index) => sum + widths[index], 0) + gap * (row.length - 1));
}

describe('packRows', () => {
    it('fills rows that a left-to-right wrap would leave half empty', () => {
        // In order these wrap as [150, 80], [120, 100], [110, 120], [100, 140], [160]: five rows.
        const widths = [150, 80, 120, 100, 110, 120, 100, 140, 160];
        const rows = packRows(widths, 300, 10);
        expect(rows).toHaveLength(4);
        expect(rows.flat().sort((a, b) => a - b)).toEqual(widths.map((_, index) => index));
        for (const width of rowWidths(rows, widths, 10)) expect(width).toBeLessThanOrEqual(300);
    });

    it('puts an item wider than the container on its own row', () => {
        expect(packRows([400, 100, 100], 300, 10)).toEqual([[0], [1, 2]]);
    });

    it('accepts sub-pixel overflow from measured widths', () => {
        expect(packRows([145.2, 145.2], 300, 10)).toEqual([[0, 1]]);
    });

    it('returns no rows for no items', () => {
        expect(packRows([], 300, 10)).toEqual([]);
    });
});
