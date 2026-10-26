import { SITE_NAME } from '@dimensiondev/constants/static';
import { type ProfilePageSourceInURL, Source } from '@dimensiondev/enums';
import { SITE_URL } from '@dimensiondev/envs/web';
import type { Metadata } from 'next';
import urlcat from 'urlcat';

import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { getProfileDisplayHandle } from '#/helpers/getProfileDisplayHandle.js';
import { formatLensRouteId } from '#/helpers/lensRouteId.js';
import { shouldIndexProfile } from '#/helpers/shouldIndexProfile.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export function createProfileMetadataFromProfile(
    profile: Profile,
    sourceInUrl: ProfilePageSourceInURL,
    pathname: string,
): Metadata {
    const ogImageUrl = urlcat(SITE_URL, '/api/og/profile/:source/:handle/image', {
        source: sourceInUrl,
        // the OG route resolves a Lens custom namespace from the route id form
        handle: profile.source === Source.Lens ? formatLensRouteId(profile.handle, profile.namespace) : profile.handle,
    });
    const handle = getProfileDisplayHandle(profile);
    const title = profile.displayName?.trim()
        ? `${profile.displayName} (@${handle}) on ${SITE_NAME}`
        : `@${handle} on ${SITE_NAME}`;
    const description = profile.bio?.trim() || `View @${handle}'s profile on ${SITE_NAME}.`;

    return createSiteMetadata(pathname, {
        title,
        description,
        // Thin/empty-shell profiles (no real display name, bio, or followers)
        // are served `noindex` to protect crawl quality, while links are still
        // followed. Rich profiles keep the default indexable behavior.
        ...(shouldIndexProfile(profile) ? {} : { robots: { index: false, follow: true } }),
        openGraph: {
            type: 'profile',
            title,
            description,
            images: [ogImageUrl],
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
            images: [ogImageUrl],
        },
    });
}
