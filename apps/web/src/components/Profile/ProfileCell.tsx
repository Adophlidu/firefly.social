import type { SocialSource } from '@dimensiondev/enums';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { cn } from '@dimensiondev/utils/cn';
import type { HTMLProps } from 'react';

import { Link } from '#/components/Link.js';
import { FollowButton } from '#/components/Profile/FollowButton.js';
import { ProfileTippy } from '#/components/Profile/ProfileTippy.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { getProfileDisplayHandle } from '#/helpers/getProfileDisplayHandle.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { resolveFireflyIdentity } from '#/helpers/resolveFireflyProfileId.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

interface Props extends HTMLProps<HTMLAnchorElement> {
    profile: Profile;
    source: SocialSource;
}

export function ProfileCell({ profile, source, className, ref, ...rest }: Props) {
    const identity = resolveFireflyIdentity(profile);
    if (!identity) return null;

    return (
        <Link
            href={getProfileUrl(profile)}
            className={cn('flex w-full px-4 py-2 hover:bg-bg', className)}
            data-disable-progress
            {...rest}
        >
            <div className="flex w-full items-center">
                <ProfileTippy identity={identity}>
                    <span>
                        <Avatar
                            className="mr-3 shrink-0 rounded-full border"
                            src={profile?.pfp || profile.pfp}
                            size={40}
                            alt={profile.handle}
                        />
                    </span>
                </ProfileTippy>
                <div className="mr-auto flex max-w-[calc(100%-16px-40px-16px-32px)] flex-col">
                    <div className="flex items-center justify-start truncate text-medium font-bold leading-5">
                        <div className="mr-2 max-w-full truncate text-left text-main">{profile.displayName}</div>
                        <SocialSourceIcon source={source} size={16} className="shrink-0" />
                    </div>
                    <div className="flex items-center gap-2 text-medium leading-6 text-secondary">
                        <p className="truncate">@{getProfileDisplayHandle(profile)}</p>
                    </div>
                </div>
                <ClickableArea>
                    <FollowButton profile={profile} variant="icon" hasMutedButton={false} />
                </ClickableArea>
            </div>
        </Link>
    );
}
