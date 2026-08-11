import type { SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';

import { useActivityConnections } from '#/components/Activity/hooks/useActivityConnections.js';

export function useActivityCurrentAccountHandle(source: SocialSource) {
    const { data } = useActivityConnections();
    switch (source) {
        case Source.Twitter:
            return data?.rawConnections.twitter.connected[0]?.handle;
        case Source.Lens:
            return (
                data?.rawConnections.lens.connected[0]?.lens?.[0]?.localName ||
                data?.rawConnections.lens.connected[0]?.lens?.[0]?.fullHandle
            );
        case Source.Farcaster:
            return data?.rawConnections.farcaster.connected[0]?.username;
        case Source.Bsky: {
            const prefix = 'bsky_';
            const rawHandle = data?.rawConnections.bsky.connected[0]?.name;
            return rawHandle?.startsWith(prefix) ? rawHandle.substring(prefix.length) : rawHandle;
        }
        default:
            safeUnreachable(source);
            return;
    }
}
