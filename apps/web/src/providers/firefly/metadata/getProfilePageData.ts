import type { ProfilePageSource } from '@dimensiondev/enums';
import { NetworkType, Source } from '@dimensiondev/enums';
import type { FireflyIdentity, FireflyProfile, WalletProfile, WalletProfiles } from '@dimensiondev/types/firefly';
import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import { isValidAddressEthereum, isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';
import type { InfiniteData } from '@tanstack/react-query';
import { compact, uniqBy } from 'lodash-es';
import { cacheLife } from 'next/cache.js';
import type { Address } from 'viem';

import { formatFireflyProfilesFromWalletProfiles } from '#/helpers/formatFireflyProfilesFromWalletProfiles.js';
import { isSameFireflyIdentity } from '#/helpers/isSameFireflyIdentity.js';
import { isSocialSource } from '#/helpers/isSource.js';
import { isWalletDomainSlug, normalizeWalletDomainSlug } from '#/helpers/isWalletDomainSlug.js';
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
import { fetchAddressByEnsName } from '#/services/fetchAddressByEnsName.js';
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

function createTimedOutWalletProfiles(identity: { source: ProfilePageSource; id: string }): WalletProfiles {
    if (identity.source !== Source.Wallet && identity.source !== Source.WalletMix) return EMPTY_WALLET_PROFILES;

    const networkType = isValidAddressEthereum(identity.id)
        ? NetworkType.Ethereum
        : isValidAddressSolana(identity.id)
          ? NetworkType.Solana
          : undefined;
    if (!networkType) return EMPTY_WALLET_PROFILES;

    const defaultProfile: WalletProfile = {
        address: identity.id as Address,
        blockchain: networkType,
        is_connected: false,
        verifiedSources: [],
    };
    return {
        ...EMPTY_WALLET_PROFILES,
        [networkType === NetworkType.Ethereum ? 'walletProfiles' : 'solanaWalletProfiles']: [defaultProfile],
    };
}

/**
 * Deadline-capped on the server: an empty result on timeout must never be written
 * to the cache entry, so the cap lives outside `getCachedRelatedProfiles`. The
 * abandoned fetch keeps running and can still warm the cache for later requests.
 */
export async function resolveRelatedProfiles(identity: {
    source: ProfilePageSource;
    id: string;
}): Promise<WalletProfiles> {
    const result = await withServerDeadline(() => getCachedRelatedProfiles(identity), PROFILE_PAGE_DATA_DEADLINE_MS);
    if (result.done) return result.value;
    logger.warn('[ssr-deadline] related profiles fetch timed out', identity);
    return createTimedOutWalletProfiles(identity);
}

/** Linked X accounts tried when looking for the Firefly account; bounds the extra lookups. */
const MAX_ACCOUNT_LOOKUPS = 3;

/**
 * `/v2/wallet/profileinfo` can return a `fireflyAccountId` with no `account` when looked up by a
 * Lens, Farcaster or wallet identity, while the lookup by a linked X account returns it (FW-8400).
 * Borrow the account from a linked X lookup, but only when that account lists this page's profile
 * too, so a page never shows someone else's Firefly tab.
 */
async function resolveMissingFireflyAccount(
    relatedProfile: WalletProfiles,
    identity: FireflyIdentity,
): Promise<WalletProfiles['account']> {
    if (relatedProfile.account?.uid || !relatedProfile.fireflyAccountId) return relatedProfile.account;
    if (identity.source === Source.Twitter) return relatedProfile.account;

    const profiles = formatFireflyProfilesFromWalletProfiles(relatedProfile) as FireflyProfile[];
    const own = profiles.find((profile) => isSameFireflyIdentity(profile.identity, identity));
    if (!own) return relatedProfile.account;

    // By handle: profile lookups send `twitterHandle`, and a numeric id there returns no account.
    const handles = compact(relatedProfile.twitterProfiles.map((profile) => profile.handle));
    const results = await Promise.all(
        handles
            .slice(0, MAX_ACCOUNT_LOOKUPS)
            .map((handle) => resolveRelatedProfiles({ source: Source.Twitter, id: handle }).catch(() => null)),
    );
    const linked = uniqBy(
        compact(results.map((result) => (result?.account?.uid ? result : null))).filter((result) =>
            (formatFireflyProfilesFromWalletProfiles(result) as FireflyProfile[]).some((profile) =>
                isSameFireflyIdentity(profile.identity, own.identity),
            ),
        ),
        (result) => result.account?.uid,
    );
    // Two accounts claiming the profile is ambiguous: show none rather than guess.
    return linked.length === 1 ? linked[0].account : relatedProfile.account;
}

interface ResolvedProfile {
    relatedProfile: WalletProfiles;
    socialProfileResult: SocialProfileResult;
    /** set when the page identity differs from the URL one */
    resolvedIdentity?: FireflyIdentity;
}

export type WalletDomainResolution = { kind: 'resolved'; address: string } | { kind: 'not-found' } | { kind: 'error' };

async function getCachedWalletDomainAddress(domain: string): Promise<string | null> {
    'use cache';
    cacheLife({ revalidate: 300 });
    // Transient errors throw so `'use cache'` never caches a 429/5xx/timeout outage as 404.
    return fetchAddressByEnsName(domain);
}

export async function resolveWalletDomainAddress(slug: string): Promise<WalletDomainResolution> {
    const normalized = normalizeWalletDomainSlug(slug);
    if (!normalized) return { kind: 'not-found' };

    try {
        const result = await withServerDeadline(
            () => getCachedWalletDomainAddress(normalized),
            PROFILE_PAGE_DATA_DEADLINE_MS,
        );
        if (!result.done) {
            logger.warn('[ssr-deadline] wallet domain resolution timed out', { domain: normalized });
            return { kind: 'error' };
        }
        return result.value ? { kind: 'resolved', address: result.value } : { kind: 'not-found' };
    } catch (error) {
        logger.warn('[wallet-domain] resolution failed transiently', { domain: normalized, error });
        return { kind: 'error' };
    }
}

function isCustomLensRouteId(identity: FireflyIdentity) {
    return identity.source === Source.Lens && !!parseLensRouteId(identity.id).namespace;
}

function isWalletDomainRouteId(identity: { source: ProfilePageSource; id: string }) {
    return (
        (identity.source === Source.Wallet || identity.source === Source.WalletMix) && isWalletDomainSlug(identity.id)
    );
}

async function resolveWalletDomainProfile(identityFromUrl: {
    source: ProfilePageSource;
    id: string;
}): Promise<ResolvedProfile> {
    const resolution = await resolveWalletDomainAddress(identityFromUrl.id);
    if (resolution.kind === 'not-found') {
        return { relatedProfile: EMPTY_WALLET_PROFILES, socialProfileResult: { kind: 'not-found' } };
    }
    if (resolution.kind === 'error') {
        return { relatedProfile: EMPTY_WALLET_PROFILES, socialProfileResult: { kind: 'absent' } };
    }

    const resolvedIdentity: FireflyIdentity = {
        source: identityFromUrl.source,
        id: resolution.address,
    };
    const relatedProfile = await resolveRelatedProfiles({ source: identityFromUrl.source, id: resolution.address });
    return { relatedProfile, socialProfileResult: { kind: 'absent' }, resolvedIdentity };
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
        : isWalletDomainRouteId(identityFromUrl)
          ? await resolveWalletDomainProfile(identityFromUrl)
          : await resolveProfile(identityFromUrl, includeSocialProfile);

    const profiles = formatFireflyProfilesFromWalletProfiles(relatedProfile) as FireflyProfile[];
    const identity = resolvedIdentity ?? fixIdentity(identityFromUrl, profiles);
    const account = await resolveMissingFireflyAccount(relatedProfile, identity);
    const { walletProfile } = resolveFireflyProfiles(identity, profiles);
    const socialProfile = socialProfileResult.kind === 'active' ? socialProfileResult.profile : null;
    const accountSuspended = socialProfileResult.kind === 'suspended';
    const accountNotFound = socialProfileResult.kind === 'not-found';

    return {
        relatedProfile: account === relatedProfile.account ? relatedProfile : { ...relatedProfile, account },
        profiles,
        identity,
        identityFromUrl,
        socialProfile,
        walletProfile,
        accountSuspended,
        accountNotFound,
    };
}
