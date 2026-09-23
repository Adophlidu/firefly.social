import type { SocialSourceInURL } from '@dimensiondev/enums';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { resolveSocialSource } from '@dimensiondev/web3/resolvers/sourceInUrl';
import { cacheLife } from 'next/cache.js';

import { compactChannelForPageTransfer } from '#/helpers/compactChannelForPageTransfer.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

export async function getChannelPageData(source: SocialSourceInURL, id: string): Promise<Channel | null> {
    'use cache';
    cacheLife({ revalidate: 300 });
    const resolvedSource = resolveSocialSource(source);
    const channel = await runInSafeAsync(() => resolveSocialMediaProvider(resolvedSource).getChannelById(id));
    if (!channel) return null;
    return compactChannelForPageTransfer(channel);
}
