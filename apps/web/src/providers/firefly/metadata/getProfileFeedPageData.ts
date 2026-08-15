import type { SocialSource } from '@dimensiondev/enums';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { cacheLife } from 'next/cache.js';

import { buildProfileFeedInitialData } from '#/helpers/buildProfileFeedInitialData.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import type { ProfileFeedInitialData } from '#/providers/firefly/metadata/getProfilePageData.js';
import { getSocialProfileByHandlePageData } from '#/providers/firefly/metadata/getSocialProfilePageData.js';

/** Fetches an anonymous first page independently from the profile header. */
export async function getProfileFeedPageData(
    source: SocialSource,
    handle: string,
): Promise<ProfileFeedInitialData | undefined> {
    'use cache';
    cacheLife({ revalidate: 60 });

    const profile = await getSocialProfileByHandlePageData(source, handle);
    if (!profile) return undefined;

    const page = await resolveSocialMediaProvider(source).getPostsByProfileId(
        profile.profileId,
        createIndicator(undefined, ''),
    );
    return buildProfileFeedInitialData(page);
}
