'use client';

import { Source } from '@dimensiondev/enums';
import { cn } from '@dimensiondev/utils/cn';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { Plural } from '@lingui/react/macro';

import type { Channel } from '#/providers/types/SocialMedia.js';

interface ChannelFollowerCountProps {
    channel: Channel;
    followerCount: number;
    countClassName?: string;
}

export function ChannelFollowerCount({ channel, followerCount, countClassName }: ChannelFollowerCountProps) {
    return (
        <data value={followerCount} className="flex items-center gap-1">
            <span className={cn('text-lightMain', countClassName)}>{nFormatter(followerCount)}</span>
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
