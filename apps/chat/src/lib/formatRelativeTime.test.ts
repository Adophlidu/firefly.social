import { describe, expect, it } from 'vitest';

import { formatRelativeTime } from '#/lib/formatRelativeTime.js';

const NOW = new Date('2026-08-21T12:00:00.000Z').getTime();

describe('formatRelativeTime', () => {
    it('formats seconds ago', () => {
        expect(formatRelativeTime('2026-08-21T11:59:30.000Z', NOW)).toBe('30 seconds ago');
    });

    it('formats minutes ago', () => {
        expect(formatRelativeTime('2026-08-21T11:45:00.000Z', NOW)).toBe('15 minutes ago');
    });

    it('formats hours ago', () => {
        expect(formatRelativeTime('2026-08-21T09:00:00.000Z', NOW)).toBe('3 hours ago');
    });

    it('formats days ago', () => {
        expect(formatRelativeTime('2026-08-18T12:00:00.000Z', NOW)).toBe('3 days ago');
    });

    it('returns an empty string for an invalid date', () => {
        expect(formatRelativeTime('not-a-date', NOW)).toBe('');
    });
});
