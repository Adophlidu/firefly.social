import type { SocialSource } from '@dimensiondev/enums';
import { PageRoute } from '@dimensiondev/enums';
import { resolveSourceInUrl } from '@dimensiondev/web3/resolvers/sourceInUrl';
import urlcat from 'urlcat';

export function resolvePostUrl(source: SocialSource, id: string) {
    if (!id) return '';

    return urlcat(PageRoute.PostDetail, { source: resolveSourceInUrl(source), id });
}
