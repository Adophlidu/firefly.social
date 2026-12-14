import { NotFoundError } from '@dimensiondev/utils/error';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AccountSuspendedError, NitterError } from '#/constants/error.js';
import { NitterAPIProvider } from '#/providers/nitter/Nitter.js';

const { fetchJson } = vi.hoisted(() => ({
    fetchJson: vi.fn(),
}));

vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson }));

const activeUser = {
    id: '1599359240917090304',
    username: 'end2endmask',
    fullname: 'end2end',
    suspended: false,
};

describe('NitterAPIProvider', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('getProfileByHandle', () => {
        it('returns profile directly on a healthy response without retrying', async () => {
            fetchJson.mockResolvedValueOnce({ code: 0, data: { user: activeUser } });

            const result = await NitterAPIProvider.getProfileByHandle('End2EndMask');

            expect(result).toEqual({ user: activeUser });
            expect(fetchJson).toHaveBeenCalledTimes(1);
            expect(fetchJson.mock.calls[0]?.[0]).toBe('https://nitter.r2d2.to/api/end2endmask/profile');
        });

        it('retries once with a cache-busting query param when Nitter returns a cached not_found', async () => {
            fetchJson
                .mockResolvedValueOnce({ code: -1, error: 'User not found', error_type: 'not_found' })
                .mockResolvedValueOnce({ code: 0, data: { user: activeUser } });

            const result = await NitterAPIProvider.getProfileByHandle('end2endmask');

            expect(result).toEqual({ user: activeUser });
            expect(fetchJson).toHaveBeenCalledTimes(2);
            expect(fetchJson.mock.calls[0]?.[0]).toBe('https://nitter.r2d2.to/api/end2endmask/profile');
            const retryUrl = new URL(fetchJson.mock.calls[1]?.[0] as string);
            expect(retryUrl.origin + retryUrl.pathname).toBe('https://nitter.r2d2.to/api/end2endmask/profile');
            expect(retryUrl.searchParams.get('_')).toMatch(/^\d+$/);
        });

        it('throws NotFoundError when the cache-busted retry also returns not_found', async () => {
            fetchJson
                .mockResolvedValueOnce({ code: -1, error: 'User not found', error_type: 'not_found' })
                .mockResolvedValueOnce({ code: -1, error: 'User not found', error_type: 'not_found' });

            await expect(NitterAPIProvider.getProfileByHandle('missing_user')).rejects.toThrow(NotFoundError);
            expect(fetchJson).toHaveBeenCalledTimes(2);
        });

        it('throws AccountSuspendedError without retrying when user is suspended', async () => {
            fetchJson.mockResolvedValueOnce({
                code: 0,
                data: { user: { ...activeUser, suspended: true } },
            });

            await expect(NitterAPIProvider.getProfileByHandle('suspended_user')).rejects.toThrow(AccountSuspendedError);
            expect(fetchJson).toHaveBeenCalledTimes(1);
        });

        it('throws NitterError without retrying on non-not_found errors', async () => {
            fetchJson.mockResolvedValueOnce({ code: -1, error: 'Rate limited', error_type: 'rate_limit' });

            await expect(NitterAPIProvider.getProfileByHandle('rate_limited')).rejects.toThrow(NitterError);
            expect(fetchJson).toHaveBeenCalledTimes(1);
        });
    });

    describe('getUserTimelineByHandle', () => {
        it('retries once with a cache-busting query param and preserves cursor on not_found', async () => {
            const timelinePayload = {
                pagination: { beginning: true, top: '', bottom: 'next' },
                timeline: [{ id: '1962428922584535187' }],
            };
            fetchJson
                .mockResolvedValueOnce({ code: -1, error: 'User not found', error_type: 'not_found' })
                .mockResolvedValueOnce({ code: 0, data: timelinePayload });

            const result = await NitterAPIProvider.getUserTimelineByHandle('end2endmask', { cursor: 'cur1' });

            expect(result).toEqual(timelinePayload);
            expect(fetchJson).toHaveBeenCalledTimes(2);
            const retryUrl = new URL(fetchJson.mock.calls[1]?.[0] as string);
            expect(retryUrl.origin + retryUrl.pathname).toBe('https://nitter.r2d2.to/api/end2endmask');
            expect(retryUrl.searchParams.get('cursor')).toBe('cur1');
            expect(retryUrl.searchParams.get('_')).toMatch(/^\d+$/);
        });

        it('returns an empty timeline when the cache-busted retry still returns not_found', async () => {
            fetchJson
                .mockResolvedValueOnce({ code: -1, error: 'User not found', error_type: 'not_found' })
                .mockResolvedValueOnce({ code: -1, error: 'User not found', error_type: 'not_found' });

            const result = await NitterAPIProvider.getUserTimelineByHandle('missing_user');

            expect(result).toEqual({
                pagination: { beginning: true, top: '', bottom: '' },
                timeline: [],
            });
            expect(fetchJson).toHaveBeenCalledTimes(2);
        });
    });
});
