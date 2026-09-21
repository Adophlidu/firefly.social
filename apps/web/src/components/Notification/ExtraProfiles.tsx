'use client';

import { Trans } from '@lingui/react/macro';

import { ProfileLink } from '#/components/Notification/ProfileLink.js';
import { UserListTippy } from '#/components/Notification/UserListTippy.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

interface Props {
    profiles: Profile[];
}

export function ExtraProfiles({ profiles }: Props) {
    return (
        <Trans>
            <ProfileLink profile={profiles[0]} />, <ProfileLink profile={profiles[1]} /> and{' '}
            <UserListTippy
                users={profiles.slice(2)}
                className="cursor-pointer underline hover:underline md:no-underline"
            >
                {profiles.length - 2} others
            </UserListTippy>
        </Trans>
    );
}
