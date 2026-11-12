import type { ProfileCategory, ProfilePageSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import urlcat from 'urlcat';

import { getFireflyProfileUrl } from '#/helpers/getFireflyProfileUrl.js';
import { isCustomLensNamespace } from '#/helpers/isCustomLensNamespace.js';
import { parseLensRouteId } from '#/helpers/lensRouteId.js';
import { resolveProfileUrl } from '#/helpers/resolveProfileUrl.js';

function resolveLensProfileUrl(
    handleOrRouteId: string,
    namespace?: string,
    category?: ProfileCategory,
    isCurrentProfile?: boolean,
) {
    // Callers holding the internal route id (`foo:0x<namespace>`) get the public form back.
    const parsed = parseLensRouteId(handleOrRouteId);
    const ns = namespace ?? parsed.namespace;
    const url = resolveProfileUrl(Source.Lens, parsed.handle, category, isCurrentProfile);
    return isCustomLensNamespace(ns) ? urlcat(url, { namespace: ns }) : url;
}

/**
 * Get the profile URL based on the source and handle/profileId.
 * @param profile - The profile object containing source, handle, and profileId.
 * @param profile.source - The source of the profile (e.g., Lens, Farcaster, Twitter, etc.).
 * @param profile.profileId - required for Wallet and WalletMix.
 * @param profile.handle - required for Lens, Farcaster, Twitter, and Bsky.
 * @param profile.namespace - Lens only: a custom username namespace, added as `?namespace=`.
 * @returns The profile URL as a string.
 */
export function getProfileUrl(
    profile: { source: ProfilePageSource | Source.Firefly; profileId?: string; handle?: string; namespace?: string },
    category?: ProfileCategory,
    isCurrentProfile?: boolean,
) {
    switch (profile.source) {
        case Source.Lens:
            if (!profile.handle) return '';
            return resolveLensProfileUrl(profile.handle, profile.namespace, category, isCurrentProfile);
        case Source.Twitter:
        case Source.Bsky:
            if (!profile.handle) return '';
            return resolveProfileUrl(profile.source, profile.handle, category, isCurrentProfile);
        case Source.Farcaster:
            if (!profile.handle && !profile.profileId) return '';
            return resolveProfileUrl(profile.source, profile.handle || profile.profileId, category, isCurrentProfile);
        case Source.Wallet:
        case Source.WalletMix:
            if (!profile.profileId) return '';
            return resolveProfileUrl(profile.source, profile.profileId, category, isCurrentProfile);
        case Source.Firefly:
            if (!profile.profileId) return '';
            return getFireflyProfileUrl(profile.profileId);
        default:
            safeUnreachable(profile.source);
            return '';
    }
}
