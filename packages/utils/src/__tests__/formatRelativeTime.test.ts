import { describe, expect, test } from 'vitest';

import { formatRelativeTime } from '../formatRelativeTime';

const NOW = new Date('2026-08-21T12:00:00.000Z').getTime();

describe('formatRelativeTime', () => {
    test('formats seconds ago', () => {
        expect(formatRelativeTime('2026-08-21T11:59:30.000Z', { now: NOW })).toBe('30 seconds ago');
    });

    test('formats minutes ago', () => {
        expect(formatRelativeTime('2026-08-21T11:45:00.000Z', { now: NOW })).toBe('15 minutes ago');
    });

    test('formats hours ago', () => {
        expect(formatRelativeTime('2026-08-21T09:00:00.000Z', { now: NOW })).toBe('3 hours ago');
    });

    test('formats days ago', () => {
        expect(formatRelativeTime('2026-08-18T12:00:00.000Z', { now: NOW })).toBe('3 days ago');
    });

    test('formats relative time with the selected locale', () => {
        expect(formatRelativeTime(NOW - 3 * 86_400_000, { locale: 'en-US', now: NOW })).toBe('3 days ago');
        expect(formatRelativeTime(NOW - 3 * 86_400_000, { locale: 'zh-Hans', now: NOW })).toBe('3天前');
    });

    test('returns an empty string for an invalid date', () => {
        expect(formatRelativeTime('not-a-date', { now: NOW })).toBe('');
    });

    test('returns an empty string when now is not finite', () => {
        expect(formatRelativeTime('2026-08-21T12:00:00.000Z', { now: Number.NaN })).toBe('');
        expect(formatRelativeTime('2026-08-21T12:00:00.000Z', { now: Number.POSITIVE_INFINITY })).toBe('');
    });
});
