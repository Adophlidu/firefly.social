import type { FollowingSource } from '@dimensiondev/enums';
import { resolveSourceInUrl } from '@dimensiondev/web3/resolvers/sourceInUrl';
import urlcat from 'urlcat';

export function resolveFollowingUrl(source: FollowingSource) {
    return urlcat(`/following/:source`, {
        source: resolveSourceInUrl(source),
    });
}
