import { type SocialSource, Source } from '@dimensiondev/enums';
import { cacheLife } from 'next/cache.js';

import { compactProfileForPageTransfer } from '#/helpers/compactProfileForPageTransfer.js';
import { hasAccountSuspendedError } from '#/helpers/hasAccountSuspendedError.js';
import { hasNotFoundError } from '#/helpers/hasNotFoundError.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { PROFILE_PAGE_DATA_DEADLINE_MS, withServerDeadline } from '#/helpers/withDeadline.js';
import { logger } from '#/libs/Logger.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export type SocialProfileResult =
    | { kind: 'active'; profile: Profile }
    | { kind: 'absent' }
    | { kind: 'not-found' }
    | { kind: 'suspended' }
    | { kind: 'pending' };

async function fetchSocialProfileResultForPage(source: SocialSource, handle: string): Promise<SocialProfileResult> {
    'use cache';

    try {
        const profile = await resolveSocialMediaProvider(source).getProfileByHandle(handle, true);
        const compacted = compactProfileForPageTransfer(profile);
        cacheLife({ revalidate: 300 });
        return compacted ? { kind: 'active', profile: compacted } : { kind: 'absent' };
    } catch (error) {
        // Returned as data: an error thrown out of 'use cache' loses its class in production
        // builds, so the layout could no longer tell it apart. Unwrap AggregateError too —
        // X's attemptUntil wraps suspended/missing with Unauthorized from the other provider.
        if (hasAccountSuspendedError(error)) {
            // Suspended states must not stick around for the full 5 minutes.
            cacheLife({ revalidate: 60 });
            return { kind: 'suspended' };
        }
        if (hasNotFoundError(error)) {
            cacheLife({ revalidate: 60 });
            // Unauthenticated SSR lookups for X only reach Nitter (the official API fails with
            // Unauthorized), and Nitter intermittently reports not_found for active accounts. Defer
            // to the client so signed-in X viewers can still resolve via the official API.
            if (source === Source.Twitter) return { kind: 'pending' };
            return { kind: 'not-found' };
        }
        // Transient errors throw: a thrown cached function writes no entry, so an
        // upstream blip is never converted into a cached absence.
        throw error;
    }
}

/**
 * The deadline applies on the server only: SSR (generateMetadata included) blocks
 * the first byte on this fetch, and a slow upstream must defer profile resolution to the client
 * instead of stalling the whole response (FW-8112). A timed-out fetch keeps
 * running in the background and can still warm the cache for the next request.
 */
export async function getSocialProfileResultByHandle(
    source: SocialSource,
    handle: string,
): Promise<SocialProfileResult> {
    try {
        const result = await withServerDeadline(
            () => fetchSocialProfileResultForPage(source, handle),
            PROFILE_PAGE_DATA_DEADLINE_MS,
        );
        if (result.done) return result.value;
        logger.warn('[ssr-deadline] social profile fetch timed out', { source, handle });
        return { kind: 'pending' };
    } catch (error) {
        // Unauthenticated X SSR depends on Nitter; defer transient failures to the client
        // without caching so signed-in X viewers can still resolve via the official API.
        if (source === Source.Twitter) {
            logger.warn('[ssr-twitter] social profile fetch failed, deferring to client', { handle, error });
            return { kind: 'pending' };
        }
        throw error;
    }
}

export async function getSocialProfileByHandlePageData(source: SocialSource, handle: string): Promise<Profile | null> {
    const result = await getSocialProfileResultByHandle(source, handle);
    return result.kind === 'active' ? result.profile : null;
}
