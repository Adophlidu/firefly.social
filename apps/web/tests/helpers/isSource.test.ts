import { Source, SourceInURL } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import {
    isBookmarkSource,
    isDiscoverSource,
    isFollowingSource,
    isNotificationSource,
    isProfilePageSource,
    isSocialDiscoverSource,
    isSocialSource,
    isSocialSourceInUrl,
    isWalletSource,
} from '#/helpers/isSource.js';

describe('isDiscoverSource', () => {
    test('accepts a listed discover source', () => {
        expect(isDiscoverSource(Source.Posts)).toBe(true);
    });

    test('rejects a source not in the discover list', () => {
        expect(isDiscoverSource(Source.Lens)).toBe(false);
    });
});

describe('isFollowingSource', () => {
    test('accepts a listed following source', () => {
        expect(isFollowingSource(Source.Transactions)).toBe(true);
    });

    test('rejects Source.WorldCup, which is a discover source but not a following source', () => {
        expect(isFollowingSource(Source.WorldCup)).toBe(false);
    });
});

describe('isSocialDiscoverSource', () => {
    test('accepts Lens, Farcaster, and Bsky', () => {
        expect(isSocialDiscoverSource(Source.Lens)).toBe(true);
        expect(isSocialDiscoverSource(Source.Farcaster)).toBe(true);
        expect(isSocialDiscoverSource(Source.Bsky)).toBe(true);
    });

    test('rejects Twitter, which requires login and is not in the default discover list', () => {
        expect(isSocialDiscoverSource(Source.Twitter)).toBe(false);
    });
});

describe('isNotificationSource', () => {
    test('accepts the notifications-index pseudo-source and every social source', () => {
        expect(isNotificationSource(Source.Notifications)).toBe(true);
        expect(isNotificationSource(Source.Bsky)).toBe(true);
    });

    test('rejects Twitter, which is not in the notification source list', () => {
        expect(isNotificationSource(Source.Twitter)).toBe(false);
    });
});

describe('isBookmarkSource', () => {
    test('accepts every listed bookmark source', () => {
        expect(isBookmarkSource(Source.Lens)).toBe(true);
        expect(isBookmarkSource(Source.Tokens)).toBe(true);
        expect(isBookmarkSource(Source.Article)).toBe(true);
    });

    test('rejects Twitter, which cannot be bookmarked', () => {
        expect(isBookmarkSource(Source.Twitter)).toBe(false);
    });
});

describe('isProfilePageSource', () => {
    test('accepts every social source plus Wallet/WalletMix', () => {
        expect(isProfilePageSource(Source.Twitter)).toBe(true);
        expect(isProfilePageSource(Source.Wallet)).toBe(true);
        expect(isProfilePageSource(Source.WalletMix)).toBe(true);
    });

    test('rejects a non-profile source', () => {
        expect(isProfilePageSource(Source.Swap)).toBe(false);
    });
});

describe('isSocialSource', () => {
    test('accepts the four social sources', () => {
        expect(isSocialSource(Source.Twitter)).toBe(true);
        expect(isSocialSource(Source.Lens)).toBe(true);
        expect(isSocialSource(Source.Farcaster)).toBe(true);
        expect(isSocialSource(Source.Bsky)).toBe(true);
    });

    test('rejects a non-social source', () => {
        expect(isSocialSource(Source.Wallet)).toBe(false);
    });

    test('rejects an undefined source', () => {
        expect(isSocialSource(undefined)).toBe(false);
    });
});

describe('isSocialSourceInUrl', () => {
    test('accepts the URL segment of a social source', () => {
        expect(isSocialSourceInUrl(SourceInURL.Lens)).toBe(true);
    });

    test('accepts the X alias, which resolves to the social Twitter source', () => {
        expect(isSocialSourceInUrl(SourceInURL.X)).toBe(true);
    });

    test('rejects a non-social segment', () => {
        expect(isSocialSourceInUrl(SourceInURL.Wallet)).toBe(false);
    });

    test('rejects an undefined segment', () => {
        expect(isSocialSourceInUrl(undefined)).toBe(false);
    });
});

describe('isWalletSource', () => {
    test('accepts Wallet and WalletMix', () => {
        expect(isWalletSource(Source.Wallet)).toBe(true);
        expect(isWalletSource(Source.WalletMix)).toBe(true);
    });

    test('rejects a social source', () => {
        expect(isWalletSource(Source.Lens)).toBe(false);
    });
});
