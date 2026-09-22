import type { DiscoverSource } from '@dimensiondev/enums';
import { resolveSourceInUrl } from '@dimensiondev/web3/resolvers/sourceInUrl';
import urlcat from 'urlcat';

export function resolveDiscoverUrl(source: DiscoverSource) {
    return urlcat(`/:source`, {
        source: resolveSourceInUrl(source),
    });
}
