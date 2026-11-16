import { describe, expect, it } from 'vitest';

import { findAdjacentAllowedDate } from '#/calendar/findAdjacentAllowedDate.js';

const day = (d: number, m = 10) => new Date(2026, m, d);
const toStrings = (dates: Date[]) => dates.map((x) => x.toLocaleDateString());

describe('findAdjacentAllowedDate', () => {
    const allowed = toStrings([day(10), day(17), day(30), day(3, 11)]);

    it('finds the next allowed day, skipping unavailable ones', () => {
        expect(findAdjacentAllowedDate(day(17), allowed, 1)).toEqual(day(30));
    });

    it('finds the previous allowed day', () => {
        expect(findAdjacentAllowedDate(day(17), allowed, -1)).toEqual(day(10));
    });

    it('crosses month boundaries', () => {
        expect(findAdjacentAllowedDate(day(30), allowed, 1)).toEqual(day(3, 11));
    });

    it('returns null at either end', () => {
        expect(findAdjacentAllowedDate(day(10), allowed, -1)).toBeNull();
        expect(findAdjacentAllowedDate(day(3, 11), allowed, 1)).toBeNull();
        expect(findAdjacentAllowedDate(day(17), [], 1)).toBeNull();
    });

    it('works from a selection that is not itself allowed', () => {
        expect(findAdjacentAllowedDate(day(12), allowed, 1)).toEqual(day(17));
        expect(findAdjacentAllowedDate(day(12), allowed, -1)).toEqual(day(10));
    });
});
