import type { ProfilePageSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import type { InfiniteData } from '@tanstack/react-query';
import { cacheLife } from 'next/cache.js';

import { AccountSuspendedError } from '#/constants/error.js';
import { formatFireflyProfilesFromWalletProfiles } from '#/helpers/formatFireflyProfilesFromWalletProfiles.js';
import { isSocialSource } from '#/helpers/isSource.js';
import { narrowToSocialSource } from '#/helpers/narrowToSocialSource.js';
import { resolveFireflyProfiles } from '#/helpers/resolveFireflyProfiles.js';
import { resolveSpecialProfileIdentity } from '#/helpers/resolveSpecialProfileIdentity.js';
import { getSocialProfileByHandlePageData } from '#/providers/firefly/metadata/getSocialProfilePageData.js';
import type { FireflyIdentity, FireflyProfile, WalletProfile } from '#/providers/types/Firefly.js';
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

type SocialProfileResult = { kind: 'active'; profile: Profile } | { kind: 'absent' } | { kind: 'suspended' };

async function resolvePublicSocialProfile(
    identityFromUrl: FireflyIdentity,
    includeSocialProfile: boolean,
): Promise<SocialProfileResult> {
    if (!includeSocialProfile || !identityFromUrl.id || !isSocialSource(identityFromUrl.source)) {
        return { kind: 'absent' };
    }

    try {
        const profile = await getSocialProfileByHandlePageData(
            narrowToSocialSource(identityFromUrl.source),
            identityFromUrl.id,
        );
        return profile ? { kind: 'active', profile } : { kind: 'absent' };
    } catch (error) {
        if (error instanceof AccountSuspendedError) return { kind: 'suspended' };
        throw error;
    }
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
    'use cache';

    const identityFromUrl = resolveSpecialProfileIdentity({ source, id: urlId });
    const [relatedProfile, socialProfileResult] = await Promise.all([
        getAllRelatedProfilesWithDefault(identityFromUrl),
        resolvePublicSocialProfile(identityFromUrl, includeSocialProfile),
    ]);

    const profiles = formatFireflyProfilesFromWalletProfiles(relatedProfile) as FireflyProfile[];
    const identity = fixIdentity(identityFromUrl, profiles);
    const { walletProfile } = resolveFireflyProfiles(identity, profiles);
    const socialProfile = socialProfileResult.kind === 'active' ? socialProfileResult.profile : null;
    const accountSuspended = socialProfileResult.kind === 'suspended';

    cacheLife({ revalidate: accountSuspended ? 60 : 300 });

    return {
        relatedProfile,
        profiles,
        identity,
        identityFromUrl,
        socialProfile,
        walletProfile,
        accountSuspended,
    };
}
