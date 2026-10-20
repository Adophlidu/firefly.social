'use client';

import type { SocialSource } from '@dimensiondev/enums';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { Plural } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import {
    HoverCardBio,
    HoverCardHeader,
    type HoverCardLinkComponent,
    HoverCardShell,
    HoverCardStat,
} from '#/hover-card/HoverCardParts.js';

/** What the source calls a channel's audience: Bluesky feeds have likes, Farcaster channels followers, Lens groups members. */
export type ChannelAudience = 'followers' | 'likes' | 'members';

export interface ChannelHoverCardProps {
    source: SocialSource;
    name: string;
    href: string;
    imageUrl?: string;
    /** e.g. `/base` or `By @handle`. */
    subtitle?: ReactNode;
    description?: ReactNode;
    followerCount: number;
    audience: ChannelAudience;
    /** Join button; omit for sources that cannot join. */
    action?: ReactNode;
    isDark?: boolean;
    LinkComponent: HoverCardLinkComponent;
}

function AudienceLabel({ audience, followerCount }: { audience: ChannelAudience; followerCount: number }) {
    switch (audience) {
        case 'likes':
            return <Plural value={followerCount} one="Like" other="Likes" />;
        case 'followers':
            return <Plural value={followerCount} one="Follower" other="Followers" />;
        case 'members':
            return <Plural value={followerCount} one="Member" other="Members" />;
    }
}

export const ChannelHoverCard = memo(function ChannelHoverCard({
    source,
    name,
    href,
    imageUrl,
    subtitle,
    description,
    followerCount,
    audience,
    action,
    isDark,
    LinkComponent,
}: ChannelHoverCardProps) {
    return (
        <HoverCardShell>
            <HoverCardHeader
                href={href}
                LinkComponent={LinkComponent}
                source={source}
                title={name}
                imageUrl={imageUrl}
                subtitle={subtitle}
                isDark={isDark}
            />
            <HoverCardBio>{description}</HoverCardBio>
            <div className="text-sm leading-5">
                <HoverCardStat
                    count={followerCount}
                    formattedCount={nFormatter(followerCount)}
                    label={<AudienceLabel audience={audience} followerCount={followerCount} />}
                    LinkComponent={LinkComponent}
                />
            </div>
            {action}
        </HoverCardShell>
    );
});
