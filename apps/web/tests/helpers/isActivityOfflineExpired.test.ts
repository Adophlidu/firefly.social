import { describe, expect, it } from 'vitest';

import { isActivityOfflineExpired } from '#/helpers/isActivityOfflineExpired.js';

const NOW = new Date('2026-08-27T00:00:00.000Z').getTime();

describe('isActivityOfflineExpired', () => {
    it('falls back to end_time when offline_time is null', () => {
        expect(isActivityOfflineExpired({ end_time: '2026-08-26T00:00:00.000Z', offline_time: null }, NOW)).toBe(true);
        expect(isActivityOfflineExpired({ end_time: '2026-08-28T00:00:00.000Z', offline_time: null }, NOW)).toBe(false);
    });

    it('stays enterable between end_time and offline_time', () => {
        const activity = { end_time: '2026-08-26T00:00:00.000Z', offline_time: '2026-09-26T00:00:00.000Z' };
        expect(isActivityOfflineExpired(activity, NOW)).toBe(false);
    });

    it('expires once offline_time passes', () => {
        const activity = { end_time: '2026-08-25T00:00:00.000Z', offline_time: '2026-08-26T00:00:00.000Z' };
        expect(isActivityOfflineExpired(activity, NOW)).toBe(true);
    });

    it('treats the exact offline_time moment as expired', () => {
        const activity = { end_time: '2026-08-25T00:00:00.000Z', offline_time: '2026-08-27T00:00:00.000Z' };
        expect(isActivityOfflineExpired(activity, NOW)).toBe(true);
    });

    it('honors offline_time over a later end_time only when configured later', () => {
        // Admin can offline an event before its nominal end_time.
        expect(
            isActivityOfflineExpired(
                { end_time: '2026-09-01T00:00:00.000Z', offline_time: '2026-08-26T00:00:00.000Z' },
                NOW,
            ),
        ).toBe(true);
    });

    it('fails open (accessible) for unparseable dates', () => {
        expect(isActivityOfflineExpired({ end_time: 'not-a-date', offline_time: null }, NOW)).toBe(false);
        expect(isActivityOfflineExpired({ end_time: '2026-08-26T00:00:00.000Z', offline_time: 'garbage' }, NOW)).toBe(
            false,
        );
    });
});
