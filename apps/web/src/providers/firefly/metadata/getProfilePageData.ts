import type { ProfilePageSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { createIndicator, type Pageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import type { InfiniteData } from '@tanstack/react-query';
import { cache } from 'react';

import { AccountSuspendedError } from '#/constants/error.js';
import { buildProfileFeedInitialData } from '#/helpers/buildProfileFeedInitialData.js';
import { formatFireflyProfilesFromWalletProfiles } from '#/helpers/formatFireflyProfilesFromWalletProfiles.js';
import { isRequestedLoginSource } from '#/helpers/isRequestedLoginSource.js';
import { isSocialSource } from '#/helpers/isSource.js';
import { narrowToSocialSource } from '#/helpers/narrowToSocialSource.js';
import { resolveFireflyProfiles } from '#/helpers/resolveFireflyProfiles.js';
import { resolveSessionHolder } from '#/helpers/resolveSessionHolder.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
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
    initialFeedPage?: ProfileFeedInitialData;
    accountSuspended: boolean;
}

function fixIdentity(identity: FireflyIdentity, profiles: FireflyProfile[]) {
    if (identity.source === Source.Farcaster || identity.source === Source.Twitter) {
        const profile = profiles.find((p) => p.identity.source === identity.source && p.displayName === identity.id);
        return profile?.identity || identity;
    }
    return identity;
}

/** Fetch the first page of a social profile's feed, or undefined if empty/unsupported. Both the
 *  fetch and the compaction run under runInSafeAsync so a malformed post drops the initial feed
 *  (the client FeedList refetches) rather than failing the whole profile page. */
async function fetchProfileFeedPage(sp: Profile): Promise<ProfileFeedInitialData | undefined> {
    return runInSafeAsync(async () => {
        const page = await resolveSocialMediaProvider(sp.source).getPostsByProfileId(
            sp.profileId,
            createIndicator(undefined, ''),
        );
        return page?.data.length ? buildProfileFeedInitialData(page) : undefined;
    });
}

/** Resolve the page's social profile, classifying lookup errors into suspended/sessionless states. */
async function resolveSocialProfile(args: {
    identityFromUrl: FireflyIdentity;
    identity: FireflyIdentity;
    walletProfile: WalletProfile | null;
    socialProfilePromise: Promise<Profile | null> | null;
    sessionless: boolean;
}): Promise<{ socialProfile: Profile | null; accountSuspended: boolean }> {
    // Wallet-address pages and pages without an id have no social profile to resolve.
    if (!args.identityFromUrl.id || args.walletProfile) return { socialProfile: null, accountSuspended: false };

    try {
        const socialProfile = await (args.socialProfilePromise ??
            getSocialProfileByHandlePageData(narrowToSocialSource(args.identity.source), args.identityFromUrl.id));
        return { socialProfile, accountSuspended: false };
    } catch (error) {
        if (error instanceof AccountSuspendedError) return { socialProfile: null, accountSuspended: true };
        if (args.sessionless) return { socialProfile: null, accountSuspended: false }; // public shell + NotLoginFallback
        throw error;
    }
}

/** Resolve the feed page that seeds the client FeedList, mirroring the original gating. */
async function resolveInitialFeedPage(args: {
    walletProfile: WalletProfile | null;
    socialProfilePromise: Promise<Profile | null> | null;
    socialProfile: Profile | null;
    feedPrefetchPromise: Promise<ProfileFeedInitialData | undefined> | undefined;
    sessionless: boolean;
}): Promise<ProfileFeedInitialData | undefined> {
    if (args.walletProfile) return undefined; // wallet-address page: no social feed
    if (args.socialProfilePromise) return args.feedPrefetchPromise; // social source: prefetched concurrently
    // Non-social edge (no eager handle lookup): fetch now, gated like the original.
    if (!args.socialProfile || args.sessionless || args.socialProfile.source === Source.Twitter) return undefined;
    return fetchProfileFeedPage(args.socialProfile);
}

// react `cache()` memoizes by argument identity, so keep the arguments primitive: the layout
// and generateMetadata must land on the same cache entry to share one fetch per request.
export const getProfilePageData = cache(
    async (source: ProfilePageSource, urlId: string): Promise<ProfilePageData | null> => {
        // Anonymous views of login-required sources degrade gracefully: profile fetch errors
        // fall back to the NotLoginFallback UI and the feed is not prefetched.
        const sessionless = isRequestedLoginSource(source) && !resolveSessionHolder(source).session;
        const identityFromUrl = resolveSpecialProfileIdentity({ source, id: urlId });

        // Concurrent flow — the wallet chain and the feed run in parallel, not in series:
        //
        //   ┌─ getAllRelatedProfilesWithDefault ──────────────────────────────┐
        //   │   profileinfo ──(addresses)──► wallet/status   (hacked flag)    │
        //   └────────────────────────────┬───────────────────────────────────┘
        //                                │ await → relatedProfile
        //                                └──► profiles, identity, walletProfile
        //
        //   ┌─ getSocialProfileByHandlePageData  (handle) ───────────────────┐   (gated on isSocialSource so
        //   └────────────────────────────┬───────────────────────────────────┘    wallet-address pages skip it)
        //                                └──► feed prefetch (timeline)   ◄ runs alongside the wallet chain
        //
        //   resolveSocialProfile   → { socialProfile, accountSuspended }
        //   resolveInitialFeedPage → initialFeedPage
        //   critical path ≈ profileinfo + wallet/status; the timeline overlaps it.
        const relatedProfilePromise = runInSafeAsync(() => getAllRelatedProfilesWithDefault(identityFromUrl));
        const socialProfilePromise =
            identityFromUrl.id && isSocialSource(identityFromUrl.source)
                ? getSocialProfileByHandlePageData(narrowToSocialSource(identityFromUrl.source), identityFromUrl.id)
                : null;
        socialProfilePromise?.catch(() => {});

        // Prefetch the feed concurrently with the wallet chain (see diagram above).
        const feedPrefetchPromise = socialProfilePromise
            ?.then((sp) => (sessionless || !sp || sp.source === Source.Twitter ? undefined : fetchProfileFeedPage(sp)))
            .catch(() => undefined);

        const relatedProfile = await relatedProfilePromise;
        if (!relatedProfile) return null;

        const profiles = formatFireflyProfilesFromWalletProfiles(relatedProfile) as FireflyProfile[];
        const identity = fixIdentity(identityFromUrl, profiles);
        const { walletProfile } = resolveFireflyProfiles(identity, profiles);

        const { socialProfile, accountSuspended } = await resolveSocialProfile({
            identityFromUrl,
            identity,
            walletProfile,
            socialProfilePromise,
            sessionless,
        });

        const initialFeedPage = await resolveInitialFeedPage({
            walletProfile,
            socialProfilePromise,
            socialProfile,
            feedPrefetchPromise,
            sessionless,
        });

        return {
            relatedProfile,
            profiles,
            identity,
            identityFromUrl,
            socialProfile,
            walletProfile,
            initialFeedPage,
            accountSuspended,
        };
    },
);
