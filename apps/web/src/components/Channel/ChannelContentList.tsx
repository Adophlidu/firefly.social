'use client';

import { ChannelTabType } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';

import { ChannelFollowerList } from '#/components/Channel/ChannelFollowerList.js';
import { ChannelMemberList } from '#/components/Channel/ChannelMemberList.js';
import { PostList } from '#/components/Channel/PostList.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

// Not `memo()`: a server component renders this, and a memo client component there is remounted
// with every RSC payload, which drops the state Next kept in the hidden page (#12805).
export function ChannelContentList({ type, channel }: { type: ChannelTabType; channel: Channel }) {
    switch (type) {
        case ChannelTabType.Posts:
            return <PostList source={channel.source} channel={channel} />;
        case ChannelTabType.Members:
            return <ChannelMemberList channelId={channel.id} source={channel.source} />;
        case ChannelTabType.Followers:
            return <ChannelFollowerList channelId={channel.id} source={channel.source} />;
        default:
            safeUnreachable(type);
            return null;
    }
}
