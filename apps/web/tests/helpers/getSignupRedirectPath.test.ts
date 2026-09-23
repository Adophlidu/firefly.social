// @vitest-environment jsdom

import { PageRoute, Source } from '@dimensiondev/enums';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { state } = vi.hoisted(() => ({
    state: { sources: [] as Source[], twitterProfileId: undefined as string | undefined },
}));

vi.mock('#/helpers/getCurrentAvailableSources.js', () => ({ getCurrentAvailableSources: () => state.sources }));
vi.mock('#/helpers/getCurrentProfileFromStorage.js', () => ({
    getCurrentProfileFromStorage: () => (state.twitterProfileId ? { profileId: state.twitterProfileId } : null),
}));
vi.mock('#/constants/twitterTimelineWhitelist.js', () => ({
    TWITTER_TIMELINE_WHITELIST_UID_SET: new Set(['allowed']),
}));
vi.mock('#/libs/Logger.js', () => ({ logger: { error: vi.fn() } }));

import { getSignupRedirectPath } from '#/helpers/getSignupRedirectPath.js';

function visit(search: string) {
    history.replaceState(null, '', `/signup${search}`);
}

describe('getSignupRedirectPath', () => {
    beforeEach(() => {
        state.sources = [Source.Farcaster];
        state.twitterProfileId = undefined;
        visit('');
    });

    afterEach(() => {
        visit('');
    });

    test('defaults to the Following feed', () => {
        expect(getSignupRedirectPath()).toBe(PageRoute.FollowingPosts);
    });

    test('returns to the page in ?next= when it is a same-origin path', () => {
        visit('?next=%2Fnotifications%3Ftab%3Dall&step=welcome');
        expect(getSignupRedirectPath()).toBe('/notifications?tab=all');
    });

    test('ignores an unsafe ?next=', () => {
        visit('?next=https%3A%2F%2Fevil.example%2F');
        expect(getSignupRedirectPath()).toBe(PageRoute.FollowingPosts);
    });

    test('sends a non-whitelisted X-only account to Discover even with ?next=', () => {
        state.sources = [Source.Twitter];
        state.twitterProfileId = 'someone';
        visit('?next=%2Ffollowing%2Fposts');
        expect(getSignupRedirectPath()).toBe(PageRoute.DiscoverPosts);
    });

    test('lets a whitelisted X-only account follow ?next=', () => {
        state.sources = [Source.Twitter];
        state.twitterProfileId = 'allowed';
        visit('?next=%2Fbookmarks%2Ftwitter');
        expect(getSignupRedirectPath()).toBe('/bookmarks/twitter');
    });
});
