import { describe, expect, it } from 'vitest';

import { formatLine } from '#/SportLineSelector.js';

describe('formatLine', () => {
    it('renders zero without a sign', () => {
        expect(formatLine(0)).toBe('0');
    });

    it('prefixes positive lines with a + sign by default', () => {
        expect(formatLine(2.5)).toBe('+2.5');
    });

    it('suppresses the + sign when showPositiveSign is false', () => {
        expect(formatLine(2.5, false)).toBe('2.5');
    });

    it('keeps the - sign for negative lines regardless of showPositiveSign', () => {
        expect(formatLine(-1.5)).toBe('-1.5');
        expect(formatLine(-1.5, false)).toBe('-1.5');
    });
});
