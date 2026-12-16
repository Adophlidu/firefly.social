'use client';

import type { SocialSource } from '@dimensiondev/enums';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { Plural, Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import {
    HoverCardBio,
    HoverCardHeader,
    type HoverCardLinkComponent,
    HoverCardShell,
    HoverCardStat,
} from '#/hover-card/HoverCardParts.js';

export interface ProfileHoverCardProps {
    source: SocialSource;
    displayName: string;
    handle: string;
    avatarUrl?: string;
    href: string;
    followingCount: number;
    followerCount: number;
    followingHref?: string;
    followersHref?: string;
    /** Rich bio from the app (e.g. markup with mentions); plain text works too. */
    bio?: ReactNode;
    /** Verification and tier badges, shown after the name. */
    badges?: ReactNode;
    /** Drawn over the avatar, e.g. a campaign decoration such as AvatarChristmasHat. */
    avatarOverlay?: ReactNode;
    /** Follow button; omit on the viewer's own profile. */
    action?: ReactNode;
    isDark?: boolean;
    LinkComponent: HoverCardLinkComponent;
}

export const ProfileHoverCard = memo(function ProfileHoverCard({
    source,
    displayName,
    handle,
    avatarUrl,
    href,
    followingCount,
    followerCount,
    followingHref,
    followersHref,
    bio,
    badges,
    avatarOverlay,
    action,
    isDark,
    LinkComponent,
}: ProfileHoverCardProps) {
    return (
        <HoverCardShell>
            <HoverCardHeader
                href={href}
                LinkComponent={LinkComponent}
                source={source}
                title={displayName}
                imageUrl={avatarUrl}
                subtitle={`@${handle}`}
                badges={badges}
                avatarOverlay={avatarOverlay}
                isDark={isDark}
            />
            <HoverCardBio>{bio}</HoverCardBio>
            <div className="flex gap-4 text-sm leading-5">
                <HoverCardStat
                    count={followingCount}
                    formattedCount={nFormatter(followingCount)}
                    label={<Trans>Following</Trans>}
                    href={followingHref}
                    LinkComponent={LinkComponent}
                />
                <HoverCardStat
                    count={followerCount}
                    formattedCount={nFormatter(followerCount)}
                    label={<Plural value={followerCount} one="Follower" other="Followers" />}
                    href={followersHref}
                    LinkComponent={LinkComponent}
                />
            </div>
            {action}
        </HoverCardShell>
    );
});
