import { describe, expect, it } from 'vitest';

import { getQuickNavTickCount, resolveQuickNavTickIndex } from '#/MessageQuickNav.js';

describe('getQuickNavTickCount', () => {
    it('draws one tick per question until the cap', () => {
        expect(getQuickNavTickCount(5)).toBe(5);
        expect(getQuickNavTickCount(10)).toBe(10);
    });

    it('stays at ten ticks once the thread is longer than the cap', () => {
        expect(getQuickNavTickCount(11)).toBe(10);
        expect(getQuickNavTickCount(50)).toBe(10);
    });
});

describe('resolveQuickNavTickIndex', () => {
    it('highlights the matching tick while count is at or below the cap', () => {
        expect(resolveQuickNavTickIndex(0, 8)).toBe(0);
        expect(resolveQuickNavTickIndex(3, 8)).toBe(3);
        expect(resolveQuickNavTickIndex(9, 10)).toBe(9);
    });

    it('maps the first and last questions onto the ends of a ten-tick rail', () => {
        expect(resolveQuickNavTickIndex(0, 25)).toBe(0);
        expect(resolveQuickNavTickIndex(24, 25)).toBe(9);
    });

    it('maps a midpoint question onto the middle of the rail', () => {
        expect(resolveQuickNavTickIndex(12, 25)).toBe(5);
    });
});
