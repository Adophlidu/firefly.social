'use client';

import { FollowCategory, Source } from '@dimensiondev/enums';
import { classNames } from '@dimensiondev/utils/classNames';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { Plural } from '@lingui/react/macro';
import { type HTMLProps, memo } from 'react';

import { Link } from '#/components/Link.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

interface FollowersLinkProps extends HTMLProps<HTMLAnchorElement> {
    profile: Profile;
}

export const FollowersLink = memo<FollowersLinkProps>(function FollowersLink({ profile, className }) {
    const followerCount = profile.followerCount;

    return (
        <Link
            href={getProfileUrl(profile, FollowCategory.Followers)}
            prefetch={false}
            className={classNames(
                'gap-1 hover:underline',
                {
                    'pointer-events-none': profile.source !== Source.Farcaster && profile.source !== Source.Lens,
                },
                className,
            )}
        >
            <data value={followerCount}>
                <span className="font-bold text-lightMain">{nFormatter(followerCount)} </span>
                <span className="text-secondary">
                    <Plural value={followerCount} one="Follower" other="Followers" />
                </span>
            </data>
        </Link>
    );
});
