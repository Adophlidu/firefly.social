import type { SocialSource } from '@dimensiondev/enums';
import { ChannelTabType, Source } from '@dimensiondev/enums';
import { resolveSourceInUrl } from '@dimensiondev/web3/resolvers/sourceInUrl';
import urlcat from 'urlcat';

export function resolveChannelUrl(id: string, source?: SocialSource, type = ChannelTabType.Posts) {
    return urlcat(`/club/:source/:id/:type`, {
        id,
        type,
        source: resolveSourceInUrl(source ?? Source.Farcaster),
    });
}
