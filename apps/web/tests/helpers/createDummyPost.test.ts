import { type ProfileSource, RestrictionType, Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { createDummyCommentPost } from '#/helpers/createDummyPost.js';
import { type Profile, ProfileStatus } from '#/providers/types/SocialMedia.js';
import type { CompositePost, OrphanPost } from '#/types/compose.js';

const getCurrentProfileFromStorageMock = vi.hoisted(() => vi.fn<(source: ProfileSource) => Profile | null>());

vi.mock('#/helpers/getCurrentProfileFromStorage.js', () => ({
    getCurrentProfileFromStorage: getCurrentProfileFromStorageMock,
}));

function createProfile(overrides: Partial<Profile> = {}): Profile {
    return {
        profileId: '0x1111111111111111111111111111111111111111',
        profileSource: Source.Lens,
        source: Source.Lens,
        handle: 'alice',
        fullHandle: 'lens/alice',
        displayName: 'Alice',
        pfp: 'https://example.com/alice.png',
        followerCount: 0,
        followingCount: 0,
        status: ProfileStatus.Active,
        verified: true,
        isProUser: false,
        ...overrides,
    };
}

function createCompositePost(overrides: Partial<CompositePost> = {}): CompositePost {
    const parentAuthor = createProfile({
        profileId: '0x2222222222222222222222222222222222222222',
        handle: 'bob',
        displayName: 'Bob',
    });
    const parentPost: OrphanPost = {
        publicationId: 'parent-pub',
        postId: 'kx4mcm2t9trbj8t9bd',
        source: Source.Lens,
        author: parentAuthor,
        metadata: {
            locale: 'en',
            content: { content: 'parent' },
        },
    };

    return {
        id: 'draft-1',
        postId: {
            [Source.Farcaster]: null,
            [Source.Lens]: '71724507241631353258057933158719459138320451122057315731744337974012146336634',
            [Source.Twitter]: null,
            [Source.Bsky]: null,
        },
        postContentURI: {
            [Source.Farcaster]: null,
            [Source.Lens]: null,
            [Source.Twitter]: null,
            [Source.Bsky]: null,
        },
        parentPost: {
            [Source.Farcaster]: null,
            [Source.Lens]: parentPost,
            [Source.Twitter]: null,
            [Source.Bsky]: null,
        },
        postError: {
            [Source.Farcaster]: null,
            [Source.Lens]: null,
            [Source.Twitter]: null,
            [Source.Bsky]: null,
        },
        chars: 'Nice post!',
        restriction: RestrictionType.Everyone,
        availableSources: [Source.Lens],
        channel: {
            [Source.Farcaster]: null,
            [Source.Lens]: null,
            [Source.Twitter]: null,
            [Source.Bsky]: null,
        },
        isAnonymous: false,
        videos: [],
        images: [],
        urls: [],
        poll: null,
        rpPayload: null,
        frames: [],
        openGraphs: [],
        ...overrides,
    };
}

describe('createDummyCommentPost', () => {
    beforeEach(() => {
        getCurrentProfileFromStorageMock.mockReset();
    });

    test('reads the Firefly Lens profile when replying with useFireflyLensAccount', () => {
        const fireflyLensProfile = createProfile({
            profileSource: Source.FireflyLens,
            handle: 'ff-123456789',
            pfp: 'https://example.com/ff.png',
        });
        getCurrentProfileFromStorageMock.mockImplementation((source) =>
            source === Source.FireflyLens ? fireflyLensProfile : null,
        );

        const post = createDummyCommentPost(Source.Lens, createCompositePost({ useFireflyLensAccount: true }));

        expect(getCurrentProfileFromStorageMock).toHaveBeenCalledWith(Source.FireflyLens);
        expect(post?.author).toEqual(fireflyLensProfile);
    });

    test('reads the Lens profile for an ordinary Lens reply', () => {
        const ownLensProfile = createProfile();
        getCurrentProfileFromStorageMock.mockImplementation((source) =>
            source === Source.Lens ? ownLensProfile : null,
        );

        const post = createDummyCommentPost(Source.Lens, createCompositePost({ useFireflyLensAccount: false }));

        expect(getCurrentProfileFromStorageMock).toHaveBeenCalledWith(Source.Lens);
        expect(post?.author).toEqual(ownLensProfile);
    });

    test('uses the explicit author when provided', () => {
        const explicitAuthor = createProfile({
            profileSource: Source.FireflyLens,
            handle: 'ff-987654321',
            pfp: 'https://example.com/explicit.png',
        });

        const post = createDummyCommentPost(
            Source.Lens,
            createCompositePost({ useFireflyLensAccount: true }),
            explicitAuthor,
        );

        expect(getCurrentProfileFromStorageMock).not.toHaveBeenCalled();
        expect(post?.author).toEqual(explicitAuthor);
    });
});
