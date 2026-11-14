import { NotificationType, Source } from '@dimensiondev/enums';
import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    listNotifications: vi.fn(),
    getPosts: vi.fn(),
    formatBskyProfile: vi.fn(),
}));

vi.mock('#/providers/bsky/SessionHolder.js', () => ({
    bskySessionHolder: { agent: { listNotifications: mocks.listNotifications, getPosts: mocks.getPosts } },
}));
vi.mock('#/providers/bsky/resolveBskyResponseData.js', () => ({
    resolveBskyResponseData: (response: { data: unknown }) => response.data,
}));
vi.mock('#/providers/bsky/formatBskyProfile.js', () => ({ formatBskyProfile: mocks.formatBskyProfile }));

import { getBskyNotifications } from '#/providers/bsky/getBskyNotifications.js';

describe('getBskyNotifications', () => {
    it('keeps the follow notification indexedAt as its timestamp', async () => {
        const author = { did: 'did:plc:author' };
        const formattedAuthor = { handle: 'author' };
        mocks.listNotifications.mockResolvedValue({
            success: true,
            data: {
                notifications: [
                    {
                        reason: 'follow',
                        cid: 'cid',
                        indexedAt: '2026-01-03T00:00:00.000Z',
                        author,
                    },
                ],
                cursor: undefined,
            },
        });
        mocks.formatBskyProfile.mockReturnValue(formattedAuthor);

        await expect(getBskyNotifications()).resolves.toMatchObject({
            data: [
                {
                    source: Source.Bsky,
                    notificationId: 'cid',
                    type: NotificationType.Follow,
                    followers: [formattedAuthor],
                    timestamp: new Date('2026-01-03T00:00:00.000Z').getTime(),
                },
            ],
        });
        // Follows carry no post lookup.
        expect(mocks.getPosts).not.toHaveBeenCalled();
    });
});
