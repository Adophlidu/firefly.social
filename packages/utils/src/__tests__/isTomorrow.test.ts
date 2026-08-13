import dayjs from 'dayjs';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { isTomorrow } from '../isTomorrow';

// All fixtures share the same time-of-day so they land exactly one/zero/N
// calendar days apart from "now" regardless of the machine's local timezone.
const NOW = '2024-01-15T10:00:00.000Z';
const TOMORROW = '2024-01-16T10:00:00.000Z';
const TODAY = NOW;
const YESTERDAY = '2024-01-14T10:00:00.000Z';
const DAY_AFTER_TOMORROW = '2024-01-17T10:00:00.000Z';

describe('isTomorrow', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(NOW));
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    test('returns true for a date string on tomorrow', () => {
        expect(isTomorrow(TOMORROW)).toBe(true);
    });

    test('returns true for a Date instance on tomorrow', () => {
        expect(isTomorrow(new Date(TOMORROW))).toBe(true);
    });

    test('returns true for a timestamp on tomorrow', () => {
        expect(isTomorrow(new Date(TOMORROW).getTime())).toBe(true);
    });

    test('returns true for a dayjs instance on tomorrow', () => {
        expect(isTomorrow(dayjs(TOMORROW))).toBe(true);
    });

    test('returns false for today', () => {
        expect(isTomorrow(TODAY)).toBe(false);
    });

    test('returns false for yesterday', () => {
        expect(isTomorrow(YESTERDAY)).toBe(false);
    });

    test('returns false for a date more than a day ahead', () => {
        expect(isTomorrow(DAY_AFTER_TOMORROW)).toBe(false);
    });

    test('returns false for undefined (treated as now)', () => {
        expect(isTomorrow(undefined)).toBe(false);
    });
});
