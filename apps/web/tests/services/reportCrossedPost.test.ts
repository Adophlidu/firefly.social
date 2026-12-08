import { FireflyPlatform, Source } from '@dimensiondev/enums';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { CompositePost } from '#/types/compose.js';

const {
    mockReportPostCreation,
    mockFireflyFetch,
    mockStoredProfiles,
    mockFireflyLensState,
    mockFireflyLensSessionHolder,
} = vi.hoisted(() => ({
    mockReportPostCreation: vi.fn(),
    mockFireflyFetch: vi.fn(),
    mockStoredProfiles: {
        current: {} as Partial<Record<Source, { profileId: string; handle: string } | null>>,
    },
    mockFireflyLensState: {
        currentProfile: null as { profileId: string; handle: string } | null,
    },
    mockFireflyLensSessionHolder: {
        session: null as { profileId: string } | null,
    },
}));

vi.mock('#/providers/firefly/report/reportPostCreation.js', () => ({
    reportPostCreation: mockReportPostCreation,
}));

vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    fireflySessionHolder: {
        fetch: mockFireflyFetch,
    },
}));

vi.mock('#/helpers/getCurrentProfileFromStorage.js', () => ({
    getCurrentProfileFromStorage: (source: Source) => mockStoredProfiles.current[source] ?? null,
}));

vi.mock('#/store/useProfileStore/useFireflyLensProfileStore.js', () => ({
    useFireflyLensProfileStore: {
        getState: () => mockFireflyLensState,
    },
}));

vi.mock('#/providers/firefly-lens/SessionHolder.js', () => ({
    fireflyLensSessionHolder: mockFireflyLensSessionHolder,
}));

import { reportCrossedPost } from '#/services/reportCrossedPost.js';

function createCompositePost(overrides: Partial<CompositePost> = {}): CompositePost {
    return {
        id: 'draft-1',
        chars: 'BTC looks strong',
        images: [],
        videos: [],
        availableSources: [Source.Lens],
        postId: {
            [Source.Farcaster]: null,
            [Source.Lens]: 'lens-post-1',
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

async function flushPromises() {
    await new Promise((resolve) => setTimeout(resolve, 0));
}

describe('reportCrossedPost', () => {
    beforeEach(() => {
        mockReportPostCreation.mockReset().mockResolvedValue('success');
        mockFireflyFetch.mockReset().mockResolvedValue({ code: 0 });
        mockStoredProfiles.current = {};
        mockFireflyLensState.currentProfile = null;
        mockFireflyLensSessionHolder.session = null;
        vi.stubGlobal('requestIdleCallback', (callback: IdleRequestCallback) => {
            callback({ didTimeout: false, timeRemaining: () => 50 });
            return 1;
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('reports Firefly-Lens Takes when no external Lens account is connected', async () => {
        mockFireflyLensState.currentProfile = { profileId: '0xFireflyLens', handle: 'ff-1001' };

        await reportCrossedPost(createCompositePost({ useFireflyLensAccount: true }));
        await flushPromises();

        expect(mockReportPostCreation).toHaveBeenCalledTimes(1);
        expect(mockReportPostCreation).toHaveBeenCalledWith(
            FireflyPlatform.Lens,
            '0xFireflyLens',
            ['text'],
            'lens-post-1',
            expect.any(String),
            { content: 'BTC looks strong' },
        );
        expect(mockFireflyFetch).toHaveBeenCalledTimes(1);
        const [url, init] = mockFireflyFetch.mock.calls[0] as [string, { method: string; body: string }];
        expect(url).toContain('/api/logpush');
        expect(init.method).toBe('POST');
        expect(JSON.parse(init.body)).toMatchObject({
            source: Source.Lens,
            platform: FireflyPlatform.Lens,
            platform_id: '0xFireflyLens',
            post_id: 'lens-post-1',
        });
    });

    it('falls back to fireflyLensSessionHolder when the Firefly Lens store and storage are empty', async () => {
        mockFireflyLensSessionHolder.session = { profileId: '0xSessionFireflyLens' };

        await reportCrossedPost(createCompositePost({ useFireflyLensAccount: true }));
        await flushPromises();

        expect(mockReportPostCreation).toHaveBeenCalledWith(
            FireflyPlatform.Lens,
            '0xSessionFireflyLens',
            ['text'],
            'lens-post-1',
            expect.any(String),
            { content: 'BTC looks strong' },
        );
        expect(mockFireflyFetch).toHaveBeenCalledTimes(1);
    });

    it('attributes Firefly-Lens Takes to the Firefly Lens account even when an external Lens account is connected', async () => {
        mockStoredProfiles.current[Source.Lens] = { profileId: '0xExternalLens', handle: 'alice' };
        mockFireflyLensState.currentProfile = { profileId: '0xFireflyLens', handle: 'ff-1001' };

        await reportCrossedPost(createCompositePost({ useFireflyLensAccount: true }));
        await flushPromises();

        expect(mockReportPostCreation).toHaveBeenCalledWith(
            FireflyPlatform.Lens,
            '0xFireflyLens',
            ['text'],
            'lens-post-1',
            expect.any(String),
            { content: 'BTC looks strong' },
        );
    });

    it('keeps attributing own-Lens posts to the external Lens account when useFireflyLensAccount is false', async () => {
        mockStoredProfiles.current[Source.Lens] = { profileId: '0xExternalLens', handle: 'alice' };
        mockFireflyLensState.currentProfile = { profileId: '0xFireflyLens', handle: 'ff-1001' };

        await reportCrossedPost(createCompositePost({ useFireflyLensAccount: false }));
        await flushPromises();

        expect(mockReportPostCreation).toHaveBeenCalledWith(
            FireflyPlatform.Lens,
            '0xExternalLens',
            ['text'],
            'lens-post-1',
            expect.any(String),
            { content: 'BTC looks strong' },
        );
    });

    it('reports cross-posted Takes with Firefly Lens for Lens and the external profile for other platforms', async () => {
        mockFireflyLensState.currentProfile = { profileId: '0xFireflyLens', handle: 'ff-1001' };
        mockStoredProfiles.current[Source.Twitter] = { profileId: 'tw-42', handle: 'trader' };

        await reportCrossedPost(
            createCompositePost({
                useFireflyLensAccount: true,
                availableSources: [Source.Lens, Source.Twitter],
                postId: {
                    [Source.Farcaster]: null,
                    [Source.Lens]: 'lens-post-1',
                    [Source.Twitter]: 'tweet-99',
                    [Source.Bsky]: null,
                },
            }),
        );
        await flushPromises();

        expect(mockReportPostCreation).toHaveBeenCalledTimes(2);
        const lensCall = mockReportPostCreation.mock.calls.find((call) => call[0] === FireflyPlatform.Lens);
        const twitterCall = mockReportPostCreation.mock.calls.find((call) => call[0] === FireflyPlatform.Twitter);
        expect(lensCall?.[1]).toBe('0xFireflyLens');
        expect(twitterCall?.[1]).toBe('tw-42');
        expect(lensCall?.[4]).toBe(twitterCall?.[4]);
    });

    it('skips reporting without throwing when no profile exists for the publishing source', async () => {
        await reportCrossedPost(createCompositePost({ useFireflyLensAccount: true }));
        await flushPromises();

        expect(mockReportPostCreation).not.toHaveBeenCalled();
        expect(mockFireflyFetch).not.toHaveBeenCalled();
    });
});
