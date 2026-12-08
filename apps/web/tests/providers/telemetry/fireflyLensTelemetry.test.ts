import { SessionType, Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Post } from '#/providers/types/SocialMedia.js';
import { EventId } from '#/providers/types/Telemetry.js';
import type { CompositePost } from '#/types/compose.js';

const { mockCaptureEvent, mockStoredProfiles, mockFireflySession, mockFireflyLensState, mockFireflyLensSessionHolder } =
    vi.hoisted(() => ({
        mockCaptureEvent: vi.fn(),
        mockStoredProfiles: {
            current: {} as Partial<Record<Source, { profileId: string; handle: string } | null>>,
        },
        mockFireflySession: {
            current: { accountIdForEvent: 'ff-acct-1' } as { accountIdForEvent: string } | null,
        },
        mockFireflyLensState: {
            currentProfile: null as { profileId: string; handle: string } | null,
        },
        mockFireflyLensSessionHolder: {
            session: null as { profileId: string } | null,
        },
    }));

vi.mock('#/providers/telemetry/index.js', () => ({
    TelemetryProvider: {
        captureEvent: mockCaptureEvent,
        captureEventInSafe: mockCaptureEvent,
    },
}));

vi.mock('#/providers/telemetry/captureActivationGuideEvent.js', () => ({
    completeActivationStep: vi.fn(),
}));

vi.mock('#/helpers/getCurrentProfileFromStorage.js', () => ({
    getCurrentProfileFromStorage: (source: Source) => mockStoredProfiles.current[source] ?? null,
}));

vi.mock('#/helpers/getSessionFromStorage.js', () => ({
    getSessionFromStorage: (sessionType: SessionType) =>
        sessionType === SessionType.Firefly ? mockFireflySession.current : null,
}));

vi.mock('#/store/useProfileStore/useFireflyLensProfileStore.js', () => ({
    useFireflyLensProfileStore: {
        getState: () => mockFireflyLensState,
    },
}));

vi.mock('#/providers/firefly-lens/SessionHolder.js', () => ({
    fireflyLensSessionHolder: mockFireflyLensSessionHolder,
}));

vi.mock('#/store/useComposeScheduleStore.js', () => ({
    useComposeScheduleStateStore: {
        getState: () => ({ scheduleTime: null }),
    },
}));

import { captureComposeEvent } from '#/providers/telemetry/captureComposeEvent.js';
import { capturePostActionEvent } from '#/providers/telemetry/capturePostActionEvent.js';

function createLensPost(overrides: Partial<Post> = {}): Post {
    return {
        postId: 'take-post-1',
        source: Source.Lens,
        author: {
            profileId: '0xAuthorLens',
            handle: 'ff-author',
            source: Source.Lens,
        },
        ...overrides,
    } as Post;
}

function createCompositePost(overrides: Partial<CompositePost> = {}): CompositePost {
    return {
        id: 'draft-1',
        chars: 'Bullish on BTC',
        images: [],
        videos: [],
        availableSources: [Source.Lens],
        postId: {
            [Source.Farcaster]: null,
            [Source.Lens]: 'take-post-new',
            [Source.Twitter]: null,
            [Source.Bsky]: null,
        },
        postContentURI: {
            [Source.Farcaster]: null,
            [Source.Lens]: null,
            [Source.Twitter]: null,
            [Source.Bsky]: null,
        },
        postError: {
            [Source.Farcaster]: null,
            [Source.Lens]: null,
            [Source.Twitter]: null,
            [Source.Bsky]: null,
        },
        parentPost: {
            [Source.Farcaster]: null,
            [Source.Lens]: null,
            [Source.Twitter]: null,
            [Source.Bsky]: null,
        },
        channel: {
            [Source.Farcaster]: null,
            [Source.Lens]: null,
            [Source.Twitter]: null,
            [Source.Bsky]: null,
        },
        restriction: 0,
        typedMessage: null,
        video: null,
        poll: null,
        rpPayload: null,
        ...overrides,
    } as CompositePost;
}

describe('Firefly Lens and Takes telemetry', () => {
    beforeEach(() => {
        mockCaptureEvent.mockReset().mockResolvedValue(undefined);
        mockStoredProfiles.current = {};
        mockFireflySession.current = { accountIdForEvent: 'ff-acct-1' };
        mockFireflyLensState.currentProfile = null;
        mockFireflyLensSessionHolder.session = null;
    });

    describe('captureComposeEvent', () => {
        it('populates Firefly Lens lens_id and lens_handle on Take compose without an external Lens account', async () => {
            mockFireflyLensState.currentProfile = { profileId: '0xFireflyLens', handle: 'ff-1001' };

            await captureComposeEvent('compose', createCompositePost({ useFireflyLensAccount: true }), {
                availableSources: [Source.Lens],
            });

            expect(mockCaptureEvent).toHaveBeenCalledWith(
                EventId.LENS_POST_SEND_SUCCESS,
                expect.objectContaining({
                    include_lens_post: true,
                    lens_id: '0xFireflyLens',
                    lens_handle: 'ff-1001',
                    lens_post_ids: ['take-post-new'],
                }),
            );
        });

        it('uses the Firefly Lens identity for a Take even when an external Lens account is also connected', async () => {
            mockStoredProfiles.current[Source.Lens] = { profileId: '0xExternalLens', handle: 'alice' };
            mockFireflyLensState.currentProfile = { profileId: '0xFireflyLens', handle: 'ff-1001' };

            await captureComposeEvent('compose', createCompositePost({ useFireflyLensAccount: true }), {
                availableSources: [Source.Lens],
            });

            expect(mockCaptureEvent).toHaveBeenCalledWith(
                EventId.LENS_POST_SEND_SUCCESS,
                expect.objectContaining({
                    lens_id: '0xFireflyLens',
                    lens_handle: 'ff-1001',
                }),
            );
        });

        it('does not leak the internal Firefly Lens profile into non-Lens posts', async () => {
            mockFireflyLensState.currentProfile = { profileId: '0xFireflyLens', handle: 'ff-1001' };
            mockStoredProfiles.current[Source.Twitter] = { profileId: 'tw-42', handle: 'trader' };

            await captureComposeEvent(
                'compose',
                createCompositePost({
                    useFireflyLensAccount: false,
                    availableSources: [Source.Twitter],
                    postId: {
                        [Source.Farcaster]: null,
                        [Source.Lens]: null,
                        [Source.Twitter]: 'tweet-1',
                        [Source.Bsky]: null,
                    },
                }),
                { availableSources: [Source.Twitter] },
            );

            expect(mockCaptureEvent).toHaveBeenCalledWith(
                EventId.X_POST_SEND_SUCCESS,
                expect.objectContaining({
                    include_lens_post: false,
                    lens_id: undefined,
                    lens_handle: undefined,
                    include_x_post: true,
                    x_id: 'tw-42',
                }),
            );
        });

        it('emits lens_post_reply_success for Firefly-Lens Take replies without an external Lens account', async () => {
            mockFireflyLensState.currentProfile = { profileId: '0xFireflyLens', handle: 'ff-1001' };
            const parentPost = createLensPost({
                postId: 'parent-take-1',
                author: { profileId: '0xOtherLens', handle: 'ff-other', source: Source.Lens } as Post['author'],
            });

            await captureComposeEvent(
                'reply',
                createCompositePost({
                    useFireflyLensAccount: true,
                    parentPost: {
                        [Source.Farcaster]: null,
                        [Source.Lens]: parentPost,
                        [Source.Twitter]: null,
                        [Source.Bsky]: null,
                    },
                }),
                { availableSources: [Source.Lens] },
            );

            expect(mockCaptureEvent).toHaveBeenCalledWith(EventId.LENS_POST_REPLY_SUCCESS, {
                firefly_account_id: 'ff-acct-1',
                lens_id: '0xFireflyLens',
                lens_handle: 'ff-1001',
                target_lens_id: '0xOtherLens',
                target_lens_handle: 'ff-other',
                target_lens_post_id: 'parent-take-1',
                is_self: false,
            });
        });

        it('computes is_self against the Firefly Lens account when replying to own Take with an external Lens connected', async () => {
            mockStoredProfiles.current[Source.Lens] = { profileId: '0xExternalLens', handle: 'alice' };
            mockFireflyLensState.currentProfile = { profileId: '0xFireflyLens', handle: 'ff-1001' };
            const ownTake = createLensPost({
                postId: 'own-take-1',
                author: { profileId: '0xFireflyLens', handle: 'ff-1001', source: Source.Lens } as Post['author'],
            });

            await captureComposeEvent(
                'reply',
                createCompositePost({
                    useFireflyLensAccount: true,
                    parentPost: {
                        [Source.Farcaster]: null,
                        [Source.Lens]: ownTake,
                        [Source.Twitter]: null,
                        [Source.Bsky]: null,
                    },
                }),
                { availableSources: [Source.Lens] },
            );

            expect(mockCaptureEvent).toHaveBeenCalledWith(
                EventId.LENS_POST_REPLY_SUCCESS,
                expect.objectContaining({
                    lens_id: '0xFireflyLens',
                    lens_handle: 'ff-1001',
                    is_self: true,
                }),
            );
        });

        it('falls back to fireflyLensSessionHolder on Take reply when store and storage are empty', async () => {
            mockFireflyLensSessionHolder.session = { profileId: '0xSessionFireflyLens' };
            const parentPost = createLensPost({ postId: 'parent-take-2' });

            await captureComposeEvent(
                'reply',
                createCompositePost({
                    useFireflyLensAccount: true,
                    parentPost: {
                        [Source.Farcaster]: null,
                        [Source.Lens]: parentPost,
                        [Source.Twitter]: null,
                        [Source.Bsky]: null,
                    },
                }),
                { availableSources: [Source.Lens] },
            );

            expect(mockCaptureEvent).toHaveBeenCalledWith(
                EventId.LENS_POST_REPLY_SUCCESS,
                expect.objectContaining({
                    lens_id: '0xSessionFireflyLens',
                    lens_handle: '',
                    target_lens_post_id: 'parent-take-2',
                }),
            );
        });
    });

    describe('capturePostActionEvent', () => {
        it('emits lens_post_share_success for Firefly-Lens-only users instead of dropping the event', async () => {
            mockFireflyLensState.currentProfile = { profileId: '0xFireflyLens', handle: 'ff-1001' };
            const post = createLensPost({ postId: 'take-share-1' });

            await capturePostActionEvent('share', post);

            expect(mockCaptureEvent).toHaveBeenCalledWith(EventId.LENS_POST_SHARE_SUCCESS, {
                firefly_account_id: 'ff-acct-1',
                lens_id: '0xFireflyLens',
                lens_handle: 'ff-1001',
                target_lens_id: '0xAuthorLens',
                target_lens_handle: 'ff-author',
                target_lens_post_id: 'take-share-1',
                is_self: false,
            });
        });

        it('prefers the external Lens account for like and unlike when both accounts exist', async () => {
            mockStoredProfiles.current[Source.Lens] = { profileId: '0xExternalLens', handle: 'alice' };
            mockFireflyLensState.currentProfile = { profileId: '0xFireflyLens', handle: 'ff-1001' };
            const post = createLensPost({ postId: 'take-like-1' });

            await capturePostActionEvent('like', post);
            await capturePostActionEvent('unlike', post);

            expect(mockCaptureEvent).toHaveBeenNthCalledWith(
                1,
                EventId.LENS_POST_LIKE_SUCCESS,
                expect.objectContaining({
                    lens_id: '0xExternalLens',
                    lens_handle: 'alice',
                    target_lens_post_id: 'take-like-1',
                }),
            );
            expect(mockCaptureEvent).toHaveBeenNthCalledWith(
                2,
                EventId.LENS_POST_UNLIKE_SUCCESS,
                expect.objectContaining({
                    lens_id: '0xExternalLens',
                    lens_handle: 'alice',
                    target_lens_post_id: 'take-like-1',
                }),
            );
        });

        it('emits lens_post_delete_success for Firefly-Lens-only users', async () => {
            mockFireflyLensState.currentProfile = { profileId: '0xFireflyLens', handle: 'ff-1001' };
            const post = createLensPost({ postId: 'take-del-1' });

            await capturePostActionEvent('delete', post);

            expect(mockCaptureEvent).toHaveBeenCalledWith(EventId.LENS_POST_DELETE_SUCCESS, {
                lens_id: '0xFireflyLens',
                lens_handle: 'ff-1001',
                lens_post_id: 'take-del-1',
            });
        });
    });
});
