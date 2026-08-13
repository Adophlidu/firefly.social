import { describe, expect, test } from 'vitest';

import { groupAndSortByDate } from '../groupAndSortByDate';

describe('groupAndSortByDate', () => {
    test('groups items by date key, sorts groups descending, and preserves order within a group', () => {
        const list = [
            { id: 1, day: '2024-01-01' },
            { id: 2, day: '2024-01-02' },
            { id: 3, day: '2024-01-01' },
        ];

        const result = groupAndSortByDate(list, (x) => x.day);

        expect(result.map((x) => x.id)).toEqual([2, 1, 3]);
    });

    test('stamps the date key only on the first item of each group', () => {
        const list = [
            { id: 1, day: '2024-01-01' },
            { id: 2, day: '2024-01-01' },
        ];

        const result = groupAndSortByDate(list, (x) => x.day);

        expect(result[0].date).toBe('2024-01-01');
        expect(result[1].date).toBeUndefined();
    });

    test('supports a custom stamp key, applied per group', () => {
        const list = [
            { id: 1, day: '2024-01-02' },
            { id: 2, day: '2024-01-01' },
            { id: 3, day: '2024-01-01' },
        ];

        const result = groupAndSortByDate(list, (x) => x.day, 'groupDate');

        expect(result[0].groupDate).toBe('2024-01-02');
        expect(result[1].groupDate).toBe('2024-01-01');
        expect(result[2].groupDate).toBeUndefined();
    });

    test('returns an empty array for an empty list', () => {
        const result = groupAndSortByDate<{ id: number; day: string }>([], (x) => x.day);

        expect(result).toEqual([]);
    });
});
