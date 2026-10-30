import { describe, expect, it, vi } from 'vitest';

import {
    farcasterCountsQuery,
    fetchFarcasterProfileCounts,
    parseFarcasterProfileCounts,
} from '#/lib/socialProfileCounts.js';

describe('farcasterCountsQuery', () => {
    const profile = { source: 'farcaster', handle: 'suji', id: '966' };

    it('skips a payload that already has both counts', () => {
        expect(farcasterCountsQuery({ ...profile, followerCount: 1, followingCount: 2 })).toBeNull();
    });

    it('looks up by fid when one count is missing', () => {
        expect(farcasterCountsQuery({ ...profile, followerCount: 1 })).toEqual({ fid: '966' });
    });

    it('looks up by handle when there is no numeric id', () => {
        expect(farcasterCountsQuery({ source: 'farcaster', handle: 'suji' })).toEqual({ handle: 'suji' });
    });

    it('leaves other networks to the payload', () => {
        expect(farcasterCountsQuery({ source: 'lens', handle: 'stani' })).toBeNull();
    });
});

describe('parseFarcasterProfileCounts', () => {
    it('reads the hub envelope', () => {
        expect(parseFarcasterProfileCounts({ code: 0, data: { followers: 5447, following: 711 } })).toEqual({
            followerCount: 5447,
            followingCount: 711,
        });
    });

    it('drops a body with no counts', () => {
        expect(parseFarcasterProfileCounts({ code: 0, data: { username: 'suji' } })).toBeNull();
    });
});

describe('fetchFarcasterProfileCounts', () => {
    it('asks the hub for follower counts on the API apps/web published', async () => {
        const fetchMock = vi.fn(async () => Response.json({ code: 0, data: { followers: 5, following: 1 } }));
        vi.stubGlobal('fetch', fetchMock);
        vi.stubGlobal('localStorage', { getItem: () => 'https://api.firefly.land', setItem: vi.fn() });

        await expect(fetchFarcasterProfileCounts({ handle: 'suji' })).resolves.toEqual({
            followerCount: 5,
            followingCount: 1,
        });
        expect(fetchMock).toHaveBeenCalledWith(
            new URL('https://api.firefly.land/v2/farcaster-hub/user/profile?handle=suji&needFollowingCount=true'),
            expect.anything(),
        );

        vi.unstubAllGlobals();
    });

    it('falls back to the build environment before apps/web has published', async () => {
        const fetchMock = vi.fn(async () => Response.json({ code: 0, data: {} }));
        vi.stubGlobal('fetch', fetchMock);

        await fetchFarcasterProfileCounts({ fid: '966' });
        // Tests run without NEXT_PUBLIC_VERCEL_ENV, i.e. as a non-production build.
        expect(fetchMock).toHaveBeenCalledWith(
            new URL('https://api-dev.firefly.land/v2/farcaster-hub/user/profile?fid=966&needFollowingCount=true'),
            expect.anything(),
        );

        vi.unstubAllGlobals();
    });
});
