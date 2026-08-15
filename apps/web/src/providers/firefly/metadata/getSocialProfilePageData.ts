import type { SocialSource } from '@dimensiondev/enums';
import { cacheLife } from 'next/cache.js';

import { compactProfileForPageTransfer } from '#/helpers/compactProfileForPageTransfer.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export async function getSocialProfileByHandlePageData(source: SocialSource, handle: string): Promise<Profile | null> {
    'use cache';
    cacheLife({ revalidate: 300 });
    const profile = await resolveSocialMediaProvider(source).getProfileByHandle(handle, true);
    return compactProfileForPageTransfer(profile);
}
