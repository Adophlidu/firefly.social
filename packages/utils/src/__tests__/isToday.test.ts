import dayjs from 'dayjs';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { isToday } from '../isToday';

describe('isToday', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2024-06-15T12:00:00'));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    test('returns true for the current date', () => {
        expect(isToday(dayjs())).toBe(true);
    });

    test('returns true for the start and end of the current day', () => {
        expect(isToday(dayjs().startOf('day'))).toBe(true);
        expect(isToday(dayjs().endOf('day'))).toBe(true);
    });

    test('returns false for yesterday', () => {
        expect(isToday(dayjs().subtract(1, 'day'))).toBe(false);
    });

    test('returns false for tomorrow', () => {
        expect(isToday(dayjs().add(1, 'day'))).toBe(false);
    });

    test('accepts a Date instance', () => {
        expect(isToday(dayjs().toDate())).toBe(true);
    });

    test('accepts a unix timestamp in milliseconds', () => {
        expect(isToday(dayjs().valueOf())).toBe(true);
    });

    test('accepts an ISO date string for the current date', () => {
        expect(isToday(dayjs().format('YYYY-MM-DD'))).toBe(true);
    });
});
