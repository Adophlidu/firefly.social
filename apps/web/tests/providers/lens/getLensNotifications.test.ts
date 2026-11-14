import { NotificationType, Source } from '@dimensiondev/enums';
import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    fetchLensNotifications: vi.fn(),
    formatLensPostV3: vi.fn(),
    formatLensProfileV3: vi.fn(),
    formatLensQuoteOrCommentV3: vi.fn(),
    isMutedLensAccount: vi.fn(),
}));

vi.mock('#/helpers/uniqProfiles.js', () => ({
    uniqProfiles: (profiles: unknown[]) => profiles,
}));
vi.mock('#/providers/lens/ensureCursor.js', () => ({ ensureCursor: vi.fn() }));
vi.mock('#/providers/lens/filterNotifications.js', () => ({
    filterNotifications: (notifications: unknown[]) => notifications,
}));
vi.mock('#/providers/lens/formatLensPost.js', () => ({
    formatLensPostV3: mocks.formatLensPostV3,
    formatLensQuoteOrCommentV3: mocks.formatLensQuoteOrCommentV3,
}));
vi.mock('#/providers/lens/formatLensProfile.js', () => ({ formatLensProfileV3: mocks.formatLensProfileV3 }));
vi.mock('#/providers/lens/isMutedLensAccount.js', () => ({ isMutedLensAccount: mocks.isMutedLensAccount }));
vi.mock('#/providers/lens/lensNotificationApi.js', () => ({
    fetchLensNotifications: mocks.fetchLensNotifications,
}));

import { getLensNotifications } from '#/providers/lens/getLensNotifications.js';

afterEach(() => {
    vi.clearAllMocks();
});

describe('getLensNotifications', () => {
    it('maps post action executions to Act notifications', async () => {
        const actor = { address: '0xactor' };
        const post = { id: 'post' };
        const formattedPost = { id: 'formatted-post' };
        const formattedActor = { profileId: 'actor' };
        mocks.fetchLensNotifications.mockResolvedValue({
            items: [
                {
                    __typename: 'PostActionExecutedNotification',
                    id: 'notification',
                    actions: [
                        {
                            __typename: 'SimpleCollectPostActionExecuted',
                            executedBy: actor,
                            executedAt: '2026-01-01T00:00:00.000Z',
                        },
                    ],
                    post,
                },
            ],
            pageInfo: { next: null },
        });
        mocks.formatLensQuoteOrCommentV3.mockReturnValue(formattedPost);
        mocks.formatLensProfileV3.mockReturnValue(formattedActor);
        mocks.isMutedLensAccount.mockReturnValue(false);

        await expect(getLensNotifications()).resolves.toMatchObject({
            data: [
                {
                    source: Source.Lens,
                    notificationId: 'notification',
                    type: NotificationType.Act,
                    actions: [formattedActor],
                    post: formattedPost,
                    timestamp: new Date('2026-01-01T00:00:00.000Z').getTime(),
                },
            ],
        });
        expect(mocks.formatLensQuoteOrCommentV3).toHaveBeenCalledWith(post);
        expect(mocks.formatLensProfileV3).toHaveBeenCalledWith(actor);
    });

    it('maps follows with the follower timestamp', async () => {
        const actor = { address: '0xactor' };
        const formattedActor = { profileId: 'actor' };
        mocks.fetchLensNotifications.mockResolvedValue({
            items: [
                {
                    __typename: 'FollowNotification',
                    id: 'notification',
                    followers: [{ account: actor, followedAt: '2026-01-02T00:00:00.000Z' }],
                },
            ],
            pageInfo: { next: null },
        });
        mocks.formatLensProfileV3.mockReturnValue(formattedActor);
        mocks.isMutedLensAccount.mockReturnValue(false);

        await expect(getLensNotifications()).resolves.toMatchObject({
            data: [
                {
                    source: Source.Lens,
                    notificationId: 'notification',
                    type: NotificationType.Follow,
                    followers: [formattedActor],
                    timestamp: new Date('2026-01-02T00:00:00.000Z').getTime(),
                },
            ],
        });
        expect(mocks.formatLensProfileV3).toHaveBeenCalledWith(actor);
    });
});
