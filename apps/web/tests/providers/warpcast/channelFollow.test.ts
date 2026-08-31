import { Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Channel } from '#/providers/types/SocialMedia.js';

const mocks = vi.hoisted(() => ({
    fetch: vi.fn(),
    getFarcasterAuthToken: vi.fn(),
}));

vi.mock('#/providers/farcaster/getFarcasterAuthToken.js', () => ({
    getFarcasterAuthToken: mocks.getFarcasterAuthToken,
}));
vi.mock('#/providers/farcaster/SessionHolder.js', () => ({
    farcasterSessionHolder: {
        fetch: mocks.fetch,
    },
}));

const { warpcastSocialMediaProvider } = await import('#/providers/warpcast/SocialMedia.js');

const channel: Channel = {
    source: Source.Farcaster,
    id: 'firefly',
    name: 'Firefly',
    imageUrl: '',
    url: '',
    parentUrl: '',
    followerCount: 0,
    timestamp: 0,
};

describe('WarpcastSocialMedia channel follow contract', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.getFarcasterAuthToken.mockResolvedValue('signed-token');
    });

    it('confirms join only when the response state is following', async () => {
        mocks.fetch.mockResolvedValue({ success: true, data: { following: true } });

        await expect(warpcastSocialMediaProvider.joinChannel(channel)).resolves.toBe(true);
        expect(mocks.fetch).toHaveBeenCalledWith('/api/warpcast/channel/follow?channelId=firefly', {
            method: 'POST',
            headers: { 'X-Token': 'signed-token' },
        });

        mocks.fetch.mockResolvedValue({ success: true, data: { following: false } });

        await expect(warpcastSocialMediaProvider.joinChannel(channel)).resolves.toBe(false);
    });

    it('confirms leave only when the response state is not following', async () => {
        mocks.fetch.mockResolvedValue({ success: true, data: { following: false } });

        await expect(warpcastSocialMediaProvider.leaveChannel(channel)).resolves.toBe(true);
        expect(mocks.fetch).toHaveBeenCalledWith('/api/warpcast/channel/follow?channelId=firefly', {
            method: 'DELETE',
            headers: { 'X-Token': 'signed-token' },
        });

        mocks.fetch.mockResolvedValue({ success: true, data: { following: true } });

        await expect(warpcastSocialMediaProvider.leaveChannel(channel)).resolves.toBe(false);
    });

    it.each(['joinChannel', 'leaveChannel'] as const)(
        'rejects %s when the outer response reports failure',
        async (method) => {
            mocks.fetch.mockResolvedValue({
                success: false,
                error: {
                    code: 'unknown',
                    message: 'Warpcast rejected the request',
                },
            });

            await expect(warpcastSocialMediaProvider[method](channel)).rejects.toThrow('Warpcast rejected the request');
        },
    );

    it.each(['joinChannel', 'leaveChannel'] as const)('propagates %s HTTP failures', async (method) => {
        const error = new Error('HTTP request failed');
        mocks.fetch.mockRejectedValue(error);

        await expect(warpcastSocialMediaProvider[method](channel)).rejects.toBe(error);
    });
});
