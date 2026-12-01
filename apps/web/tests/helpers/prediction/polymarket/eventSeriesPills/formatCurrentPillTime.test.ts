import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { formatCurrentPillTime } from '#/helpers/prediction/polymarket/eventSeriesPills/formatSeriesPillTime.js';

const labels = { todayLabel: 'Today', tomorrowLabel: 'Tomorrow' };

describe('formatCurrentPillTime', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-12-01T10:00:00Z'));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('shows the plain date without relative labels', () => {
        const event = { slug: 'bitcoin-above-on-december-1-2026', endDate: '2026-12-01T17:00:00Z' };
        expect(formatCurrentPillTime(event)).toBe('Dec 1');
    });

    it('shows Today and Tomorrow for daily series when labels are given', () => {
        expect(
            formatCurrentPillTime(
                { slug: 'bitcoin-above-on-december-1-2026', endDate: '2026-12-01T17:00:00Z' },
                labels,
            ),
        ).toBe('Today');
        expect(
            formatCurrentPillTime(
                { slug: 'bitcoin-above-on-december-2-2026', endDate: '2026-12-02T17:00:00Z' },
                labels,
            ),
        ).toBe('Tomorrow');
        expect(
            formatCurrentPillTime(
                { slug: 'bitcoin-above-on-december-3-2026', endDate: '2026-12-03T17:00:00Z' },
                labels,
            ),
        ).toBe('Dec 3');
    });

    it('keeps the time label for hourly series', () => {
        const event = {
            slug: 'bitcoin-up-or-down-december-1-12pm-et',
            endDate: '2026-12-01T18:00:00Z',
        };
        expect(formatCurrentPillTime(event, labels)).toBe('1:00PM');
    });
});
