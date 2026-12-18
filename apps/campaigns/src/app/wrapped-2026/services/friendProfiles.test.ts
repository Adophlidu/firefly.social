import { FireflyPlatform } from '@dimensiondev/enums';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import type { Friend } from '#/app/wrapped-2026/services/friends.js';

const requestFireflyApi = vi.fn();

vi.mock('#/app/wrapped-2026/campaign.js', () => ({
    campaign: { requestFireflyApi: (...args: unknown[]) => requestFireflyApi(...args) },
}));

const { fetchFriendMentionProfiles } = await import('#/app/wrapped-2026/services/friendProfiles.js');

const lensFriend: Friend = {
    platform: 'lens',
    id: '0xabc',
    handle: 'binrui',
    name: 'Binrui',
    avatar: null,
};

describe('fetchFriendMentionProfiles', () => {
    beforeEach(() => {
        requestFireflyApi.mockReset();
    });

    test('returns the friend alone when profileinfo is empty', async () => {
        requestFireflyApi.mockResolvedValue(null);

        await expect(fetchFriendMentionProfiles(lensFriend)).resolves.toEqual([
            {
                platform_id: '0xabc',
                platform: FireflyPlatform.Lens,
                handle: 'binrui',
                name: 'Binrui',
                hit: true,
                score: 0,
            },
        ]);
        expect(requestFireflyApi).toHaveBeenCalledWith('/v2/wallet/profileinfo', {
            query: { lensProfileId: '0xabc' },
            auth: false,
            allowNullData: true,
            signal: undefined,
        });
    });

    test('merges linked Farcaster and Lens profiles for cross-at', async () => {
        requestFireflyApi.mockResolvedValue({
            lensProfilesV3: [
                {
                    id: '0xabc',
                    nameSpace: 'lens',
                    localName: 'binrui',
                    fullHandle: 'lens/binrui',
                    isDefault: true,
                },
            ],
            farcasterProfiles: [{ fid: 42, username: 'binrui.eth', display_name: 'Binrui', isDefault: true }],
        });

        await expect(fetchFriendMentionProfiles(lensFriend)).resolves.toEqual([
            {
                platform_id: 'binrui',
                platform: FireflyPlatform.Lens,
                handle: 'binrui',
                name: 'binrui',
                hit: true,
                score: 0,
            },
            {
                platform_id: '42',
                platform: FireflyPlatform.Farcaster,
                handle: 'binrui.eth',
                name: 'Binrui',
                hit: true,
                score: 0,
            },
        ]);
    });

    test('keeps the friend profile when the lookup throws', async () => {
        requestFireflyApi.mockRejectedValue(new Error('offline'));

        await expect(fetchFriendMentionProfiles(lensFriend)).resolves.toEqual([
            {
                platform_id: '0xabc',
                platform: FireflyPlatform.Lens,
                handle: 'binrui',
                name: 'Binrui',
                hit: true,
                score: 0,
            },
        ]);
    });
});
