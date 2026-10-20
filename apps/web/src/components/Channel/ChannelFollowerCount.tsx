'use client';

import { Source } from '@dimensiondev/enums';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { Plural } from '@lingui/react/macro';

import type { Channel } from '#/providers/types/SocialMedia.js';

interface ChannelFollowerCountProps {
    channel: Channel;
    followerCount: number;
}

export function ChannelFollowerCount({ channel, followerCount }: ChannelFollowerCountProps) {
    return (
        <data value={followerCount} className="flex items-center gap-1">
            <span className="text-lightMain">{nFormatter(followerCount)}</span>
            <span className="text-secondary">
                {channel.source === Source.Bsky ? (
                    <Plural value={followerCount} one="Like" other="Likes" />
                ) : channel.source === Source.Farcaster ? (
                    <Plural value={followerCount} one="Follower" other="Followers" />
                ) : (
                    <Plural value={followerCount} one="Member" other="Members" />
                )}
            </span>
        </data>
    );
}
