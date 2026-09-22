import type { SocialSource } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { resolveSourceInUrl } from '@dimensiondev/web3/resolvers/sourceInUrl';
import urlcat from 'urlcat';

export function formatFireflyPostUrl(source: SocialSource, articleId: string): string {
    if (!articleId) return '';

    return urlcat(envs.external.NEXT_PUBLIC_SITE_URL, '/post/:id', {
        id: articleId,
        s: resolveSourceInUrl(source),
    });
}
