import { describe, expect, test } from 'vitest';

import { formatSportPeriod } from '#/helpers/prediction/formatSportPeriod.js';

describe('formatSportPeriod', () => {
    test.each([
        ['End Q3', 'End of Q3'],
        ['end p2', 'End of P2'],
        ['HT', 'Halftime'],
        ['Halftime', 'Halftime'],
        ['1H', '1st Half'],
        ['2nd Half', '2nd Half'],
        ['Penalty Shootout', 'Penalty shootout'],
    ])('maps %s to a translatable label', (input, expected) => {
        expect(formatSportPeriod(input)).toBe(expected);
    });

    test('passes short codes and unknown values through', () => {
        expect(formatSportPeriod('Q3')).toBe('Q3');
        expect(formatSportPeriod('OT')).toBe('OT');
        expect(formatSportPeriod('Top 5th')).toBe('Top 5th');
    });

    test('keeps empty values', () => {
        expect(formatSportPeriod(undefined)).toBeUndefined();
        expect(formatSportPeriod('')).toBe('');
    });
});
