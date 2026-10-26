import type { ProfilePageSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import type { FireflyIdentity, FireflyProfile, WalletProfile, WalletProfiles } from '@dimensiondev/types/firefly';
import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import type { InfiniteData } from '@tanstack/react-query';
import { cacheLife } from 'next/cache.js';

import { formatFireflyProfilesFromWalletProfiles } from '#/helpers/formatFireflyProfilesFromWalletProfiles.js';
import { isSocialSource } from '#/helpers/isSource.js';
import { parseLensRouteId } from '#/helpers/lensRouteId.js';
import { narrowToSocialSource } from '#/helpers/narrowToSocialSource.js';
import { resolveFireflyProfiles } from '#/helpers/resolveFireflyProfiles.js';
import { resolveSpecialProfileIdentity } from '#/helpers/resolveSpecialProfileIdentity.js';
import { PROFILE_PAGE_DATA_DEADLINE_MS, withServerDeadline } from '#/helpers/withDeadline.js';
import { logger } from '#/libs/Logger.js';
import {
    getSocialProfileResultByHandle,
    type SocialProfileResult,
} from '#/providers/firefly/metadata/getSocialProfilePageData.js';
import type { Post, Profile } from '#/providers/types/SocialMedia.js';
import { getAllRelatedProfilesWithDefault } from '#/services/getAllRelatedProfilesWithDefault.js';

export type ProfileFeedInitialData = InfiniteData<Pageable<Post, PageIndicator>, string>;

export interface ProfilePageData {
    relatedProfile: NonNullable<Awaited<ReturnType<typeof getAllRelatedProfilesWithDefault>>>;
    profiles: FireflyProfile[];
    identity: FireflyIdentity;
    identityFromUrl: FireflyIdentity;
    socialProfile: Profile | null;
    walletProfile: WalletProfile | null;
    accountSuspended: boolean;
    /** the social source confirmed the account does not exist */
    accountNotFound: boolean;
}

function fixIdentity(identity: FireflyIdentity, profiles: FireflyProfile[]) {
    if (identity.source === Source.Farcaster || identity.source === Source.Twitter) {
        const profile = profiles.find((candidate) => {
            return candidate.identity.source === identity.source && candidate.displayName === identity.id;
        });
        return profile?.identity || identity;
    }
    return identity;
}

async function resolvePublicSocialProfile(
    identityFromUrl: FireflyIdentity,
    includeSocialProfile: boolean,
): Promise<SocialProfileResult> {
    if (!includeSocialProfile || !identityFromUrl.id || !isSocialSource(identityFromUrl.source)) {
        return { kind: 'absent' };
    }

    // Suspended is encoded as data (with a shorter cache lifetime) inside the
    // cached fetch; transient errors still throw so nothing stale is cached.
    return getSocialProfileResultByHandle(narrowToSocialSource(identityFromUrl.source), identityFromUrl.id);
}

const EMPTY_WALLET_PROFILES: WalletProfiles = {
    walletProfiles: [],
    solanaWalletProfiles: [],
    lensProfilesV3: [],
    farcasterProfiles: [],
    twitterProfiles: [],
    bskyProfiles: [],
};

async function getCachedRelatedProfiles(identity: { source: ProfilePageSource; id: string }): Promise<WalletProfiles> {
    'use cache';
    cacheLife({ revalidate: 300 });
    return getAllRelatedProfilesWithDefault(identity);
}

/**
 * Deadline-capped on the server: an empty result on timeout must never be written
 * to the cache entry, so the cap lives outside `getCachedRelatedProfiles`. The
 * abandoned fetch keeps running and can still warm the cache for later requests.
 */
async function resolveRelatedProfiles(identity: { source: ProfilePageSource; id: string }): Promise<WalletProfiles> {
    const result = await withServerDeadline(() => getCachedRelatedProfiles(identity), PROFILE_PAGE_DATA_DEADLINE_MS);
    if (result.done) return result.value;
    logger.warn('[ssr-deadline] related profiles fetch timed out', identity);
    return EMPTY_WALLET_PROFILES;
}

interface ResolvedProfile {
    relatedProfile: WalletProfiles;
    socialProfileResult: SocialProfileResult;
    /** set when the page identity differs from the URL one */
    resolvedIdentity?: FireflyIdentity;
}

function isCustomLensRouteId(identity: FireflyIdentity) {
    return identity.source === Source.Lens && !!parseLensRouteId(identity.id).namespace;
}

/**
 * Firefly knows Lens accounts by global local name, so a custom-namespace account is looked up
 * by address once Lens has resolved it; that address is also its identity (see
 * `resolveFireflyLensProfileId`). Sequential, unlike the common path, but such accounts are rare.
 */
async function resolveCustomLensProfile(
    identityFromUrl: FireflyIdentity,
    includeSocialProfile: boolean,
): Promise<ResolvedProfile> {
    const socialProfileResult = await resolvePublicSocialProfile(identityFromUrl, includeSocialProfile);
    if (socialProfileResult.kind !== 'active') return { relatedProfile: EMPTY_WALLET_PROFILES, socialProfileResult };

    const resolvedIdentity: FireflyIdentity = {
        source: Source.Lens,
        id: socialProfileResult.profile.profileId.toLowerCase(),
    };
    const relatedProfile = await resolveRelatedProfiles({ source: Source.Lens, id: resolvedIdentity.id });
    return { relatedProfile, socialProfileResult, resolvedIdentity };
}

async function resolveProfile(
    identityFromUrl: { source: ProfilePageSource; id: string },
    includeSocialProfile: boolean,
): Promise<ResolvedProfile> {
    const [relatedProfile, socialProfileResult] = await Promise.all([
        resolveRelatedProfiles(identityFromUrl),
        resolvePublicSocialProfile(identityFromUrl, includeSocialProfile),
    ]);
    return { relatedProfile, socialProfileResult };
}

/**
 * Shared profile-subject data only. Viewer/session state must never enter this cache.
 * Login-required sources pass includeSocialProfile=false and resolve their profile on the client.
 */
export async function getProfilePageData(
    source: ProfilePageSource,
    urlId: string,
    includeSocialProfile = true,
): Promise<ProfilePageData> {
    const identityFromUrl = resolveSpecialProfileIdentity({ source, id: urlId });
    const { relatedProfile, socialProfileResult, resolvedIdentity } = isCustomLensRouteId(identityFromUrl)
        ? await resolveCustomLensProfile(identityFromUrl, includeSocialProfile)
        : await resolveProfile(identityFromUrl, includeSocialProfile);

    const profiles = formatFireflyProfilesFromWalletProfiles(relatedProfile) as FireflyProfile[];
    const identity = resolvedIdentity ?? fixIdentity(identityFromUrl, profiles);
    const { walletProfile } = resolveFireflyProfiles(identity, profiles);
    const socialProfile = socialProfileResult.kind === 'active' ? socialProfileResult.profile : null;
    const accountSuspended = socialProfileResult.kind === 'suspended';
    const accountNotFound = socialProfileResult.kind === 'not-found';

    return {
        relatedProfile,
        profiles,
        identity,
        identityFromUrl,
        socialProfile,
        walletProfile,
        accountSuspended,
        accountNotFound,
    };
}
