import { describe, expect, it } from 'vitest';

import { resolveActivityPeriod } from '#/app/gta6/helpers/resolveActivityPeriod.js';

const fallback = { startTime: Date.UTC(2026, 10, 20), endTime: Date.UTC(2026, 10, 26, 15) };

describe('resolveActivityPeriod', () => {
    it('reads the period from the activity', () => {
        expect(
            resolveActivityPeriod({ start_time: '2026-11-21T00:00:00Z', end_time: '2026-11-30T12:00:00Z' }, fallback),
        ).toEqual({ startTime: Date.UTC(2026, 10, 21), endTime: Date.UTC(2026, 10, 30, 12) });
    });

    it('falls back when there is no activity', () => {
        expect(resolveActivityPeriod(null, fallback)).toBe(fallback);
        expect(resolveActivityPeriod(undefined, fallback)).toBe(fallback);
    });

    it('falls back as a whole when a time cannot be parsed', () => {
        expect(resolveActivityPeriod({ start_time: '2026-11-21T00:00:00Z', end_time: '' }, fallback)).toBe(fallback);
        expect(resolveActivityPeriod({ start_time: 'soon', end_time: '2026-11-30T12:00:00Z' }, fallback)).toBe(
            fallback,
        );
    });

    it('falls back when the end is not after the start', () => {
        expect(
            resolveActivityPeriod({ start_time: '2026-11-30T12:00:00Z', end_time: '2026-11-21T00:00:00Z' }, fallback),
        ).toBe(fallback);
    });
});
