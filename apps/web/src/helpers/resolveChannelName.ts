import type { SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';

import type { Channel } from '#/providers/types/SocialMedia.js';

function getChannelName(source: SocialSource, name: string, channelPrefix = true) {
    if (!channelPrefix || !name) return name;

    switch (source) {
        case Source.Lens:
        case Source.Bsky:
            return name.startsWith('#') ? name : `#${name}`;
        case Source.Farcaster:
        case Source.Twitter:
            // Some Farcaster channels already include the slash in their display name, e.g. "/replyguys"
            return name.startsWith('/') ? name : `/${name}`;
        default:
            safeUnreachable(source);
            return name;
    }
}

export function resolveChannelName(channel: Channel, channelPrefix = true) {
    return getChannelName(channel.source, channel.name, channelPrefix);
}
