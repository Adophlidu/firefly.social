'use client';

import { ENABLED_FOLLOWING_LIST_SOURCES } from '@dimensiondev/constants/computed';
import { FollowCategory } from '@dimensiondev/enums';
import { GlobeIcon } from '@dimensiondev/icons/GlobeIcon';
import { LocationIcon } from '@dimensiondev/icons/LocationIcon';
import { TextOverflowTooltip } from '@dimensiondev/ui/TextOverflowTooltip';
import { cn } from '@dimensiondev/utils/cn';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { Plural, Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';

import { Link } from '#/components/Link.js';
import { BioMarkup } from '#/components/Markup/BioMarkup.js';
import { NoSSR } from '#/components/NoSSR.js';
import { Mutuals } from '#/components/Profile/Mutuals.js';
import { ProfileAction } from '#/components/Profile/ProfileAction.js';
import { ProfileBadges } from '#/components/ProfileBadges/index.js';
import { ProfileBadgeSurface } from '#/components/ProfileBadges/types.js';
import { ProfileVerifyBadge } from '#/components/ProfileVerifyBadge/index.js';
import { getProfileDisplayHandle } from '#/helpers/getProfileDisplayHandle.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { useRefreshedProfileInProfilePage } from '#/hooks/useRefreshedProfile.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

interface InfoProps {
    profile: Profile;
    accountSwitcher?: ReactNode;
}

/**
 * Marks the info card row the title bar watches (render it as `data-profile-action`). An attribute, not an id:
 * Cache Components keeps recently visited profiles mounted but hidden (`<Activity>`), so several can exist.
 */
export const PROFILE_ACTION_SELECTOR = '[data-profile-action]';

function formatWebsite(website: string) {
    try {
        const url = new URL(website.startsWith('http') ? website : `https://${website}`);
        return { href: url.href, label: `${url.host}${url.pathname === '/' ? '' : url.pathname}` };
    } catch {
        return null;
    }
}

export function SocialProfileInfo(props: InfoProps) {
    const { profile } = useRefreshedProfileInProfilePage(props.profile);
    const { source, followerCount = 0, followingCount = 0 } = profile;
    const website = profile.website ? formatWebsite(profile.website) : null;
    const followLinkClassName = cn('gap-1 hover:underline', {
        'pointer-events-none': !ENABLED_FOLLOWING_LIST_SOURCES.includes(source),
    });

    return (
        <div className="flex w-full flex-col gap-2">
            <div className="flex w-full items-start gap-3">
                <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex h-[30px] min-w-0 items-center gap-1">
                        <TextOverflowTooltip content={profile.displayName} placement="top">
                            <h1 className="min-w-0 truncate text-xl font-bold leading-[30px] text-lightMain">
                                {!profile.displayName ? '-' : profile.displayName}
                            </h1>
                        </TextOverflowTooltip>
                        <ProfileVerifyBadge className="flex shrink-0 items-center space-x-1" profile={profile} />
                        <ProfileBadges
                            surface={ProfileBadgeSurface.ProfilePage}
                            target={{ type: 'profile', profile }}
                            className="shrink-0"
                        />
                        {props.accountSwitcher}
                    </div>
                    <span className="truncate text-xs leading-4 text-secondary">
                        @{getProfileDisplayHandle(profile)}
                    </span>
                </div>
                <div data-profile-action className="flex shrink-0 items-center gap-2">
                    <NoSSR>
                        <ProfileAction profile={profile} />
                    </NoSSR>
                </div>
            </div>

            {profile.bio ? (
                <BioMarkup
                    className="break-word text-medium max-md:line-clamp-3"
                    source={profile.source}
                    profile={profile}
                >
                    {profile.bio}
                </BioMarkup>
            ) : null}

            {profile.location || website ? (
                <div className="flex min-w-0 flex-wrap gap-x-3 gap-y-1 text-xs leading-4 text-secondary">
                    {profile.location ? (
                        <span className="inline-flex min-w-0 items-center gap-1">
                            <LocationIcon width={14} height={14} className="shrink-0" />
                            <span className="truncate">{profile.location}</span>
                        </span>
                    ) : null}
                    {website ? (
                        <Link
                            href={website.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-w-0 items-center gap-1 hover:underline"
                        >
                            <GlobeIcon width={14} height={14} className="shrink-0" />
                            <span className="truncate">{website.label}</span>
                        </Link>
                    ) : null}
                </div>
            ) : null}

            <div className="flex gap-3 text-sm leading-5">
                <Link href={getProfileUrl(profile, FollowCategory.Following)} className={followLinkClassName}>
                    <data value={followingCount}>
                        <span className="font-bold text-lightMain">{nFormatter(followingCount)} </span>
                        <span className="text-xs text-secondary">
                            <Trans>Following</Trans>
                        </span>
                    </data>
                </Link>
                <Link href={getProfileUrl(profile, FollowCategory.Followers)} className={followLinkClassName}>
                    <data value={followerCount}>
                        <span className="font-bold text-lightMain">{nFormatter(followerCount)} </span>
                        <span className="text-xs text-secondary">
                            <Plural value={followerCount} one="Follower" other="Followers" />
                        </span>
                    </data>
                </Link>
            </div>
            <Mutuals profile={profile} />
        </div>
    );
}
