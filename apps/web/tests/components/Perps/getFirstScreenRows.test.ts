import { describe, expect, it } from 'vitest';

import { getFirstScreenRows } from '#/components/Perps/getFirstScreenRows.js';

const TRADES = { headerHeight: 74, rowHeight: 46 };

describe('getFirstScreenRows', () => {
    it('fills the panel of a small phone, a large phone and a tablet', () => {
        expect(getFirstScreenRows(640, TRADES)).toBe(4);
        expect(getFirstScreenRows(664, TRADES)).toBe(5);
        expect(getFirstScreenRows(800, TRADES)).toBe(8);
        expect(getFirstScreenRows(1024, TRADES)).toBe(9);
    });

    it('keeps the panel between its smallest and largest height', () => {
        expect(getFirstScreenRows(390, TRADES)).toBe(getFirstScreenRows(600, TRADES));
        expect(getFirstScreenRows(2000, TRADES)).toBe(getFirstScreenRows(1024, TRADES));
    });
});
