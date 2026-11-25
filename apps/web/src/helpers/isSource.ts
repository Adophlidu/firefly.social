import {
    BOOKMARK_SOURCES,
    DISCOVER_SOURCES,
    FOLLOWING_SOURCES,
    PROFILE_PAGE_SOURCES,
    SOCIAL_DISCOVER_SOURCE,
    SORTED_SOCIAL_SOURCES,
} from '@dimensiondev/constants/computed';
import type {
    BookmarkSource,
    DiscoverSource,
    FollowingSource,
    ProfilePageSource,
    SocialDiscoverSource,
    SocialSource,
    SocialSourceInURL,
    SourceInURL,
} from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { resolveSourceInUrl, resolveSourceInUrlForApi } from '@dimensiondev/web3/resolvers/sourceInUrl';

import { FEATURE_FLAGS } from '#/constants/featureFlags.js';

export function isDiscoverSource(source: string): source is DiscoverSource {
    return (DISCOVER_SOURCES as string[]).includes(source);
}

export function isFollowingSource(source: string): source is FollowingSource {
    return FOLLOWING_SOURCES.includes(source as FollowingSource);
}

/** The Home Takes tab exists only while the LTP-1 comments switch is on. */
export function isHomeTakesSource(source: string): source is Source.Takes {
    return FEATURE_FLAGS.comments && source === Source.Takes;
}

export function isSocialDiscoverSource(source: string): source is SocialDiscoverSource {
    return SOCIAL_DISCOVER_SOURCE.includes(source as SocialDiscoverSource);
}

export function isBookmarkSource(source: string): source is BookmarkSource {
    return BOOKMARK_SOURCES.includes(source as BookmarkSource);
}

export function isProfilePageSource(source: string): source is ProfilePageSource {
    return PROFILE_PAGE_SOURCES.includes(source as ProfilePageSource);
}

export function isSocialSource(source?: Source): source is SocialSource {
    if (!source) return false;
    return SORTED_SOCIAL_SOURCES.includes(source as SocialSource);
}

export function isSocialSourceInUrl(sourceInUrl?: SourceInURL): sourceInUrl is SocialSourceInURL {
    if (!sourceInUrl) return false;
    return SORTED_SOCIAL_SOURCES.some(
        (source) => resolveSourceInUrl(source) === sourceInUrl || resolveSourceInUrlForApi(source) === sourceInUrl,
    );
}

export function isWalletSource(source: string): source is Source.Wallet | Source.WalletMix {
    return [Source.Wallet, Source.WalletMix].includes(source as Source.Wallet | Source.WalletMix);
}
