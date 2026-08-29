import { Locale } from '@dimensiondev/enums';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { getTwitterFormat } from '#/helpers/formatTimestamp.js';

const NOW = '2026-08-29T12:00:00.000Z';

describe('getTwitterFormat', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(NOW));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    test.each([
        [Locale.en, '5m'],
        [Locale.es, '5min'],
        [Locale.ja, '5分'],
        [Locale.ko, '5분'],
        [Locale.zhHans, '5分钟'],
        [Locale.zhHant, '5分鐘'],
    ] as const)('formats a 5-minute-old timestamp for %s', (locale, expected) => {
        expect(getTwitterFormat(Date.now() - 5 * 60 * 1000, locale)).toBe(expected);
    });

    test('formats seconds, hours, and the now bucket in English', () => {
        expect(getTwitterFormat(Date.now(), Locale.en)).toBe('Now');
        expect(getTwitterFormat(Date.now() - 12 * 1000, Locale.en)).toBe('12s');
        expect(getTwitterFormat(Date.now() - 3 * 60 * 60 * 1000, Locale.en)).toBe('3h');
    });

    test('formats same-year dates without a year and older dates with one', () => {
        expect(getTwitterFormat('2026-03-04T12:00:00.000Z', Locale.en)).toBe('Mar 4');
        expect(getTwitterFormat('2024-03-04T12:00:00.000Z', Locale.en)).toBe('Mar 4, 2024');
    });

    test('returns an empty string for an invalid date', () => {
        expect(getTwitterFormat('not-a-date', Locale.ja)).toBe('');
    });
});
