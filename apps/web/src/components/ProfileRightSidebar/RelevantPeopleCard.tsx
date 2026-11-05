'use client';

import { RelevantPeopleCard as RelevantPeopleCardUI } from '@dimensiondev/ui/signed-out/RelevantPeopleCard';
import { memo, useMemo } from 'react';

import { BioMarkup } from '#/components/Markup/BioMarkup.js';
import { openLoginModal } from '#/controllers/openLoginModal.js';
import { getProfileDisplayHandle } from '#/helpers/getProfileDisplayHandle.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

interface RelevantPeopleCardProps {
    profile: Profile;
}

/** The viewed profile with a Follow button; the aside it lives in is shown to signed-out visitors only. */
export const RelevantPeopleCard = memo(function RelevantPeopleCard({ profile }: RelevantPeopleCardProps) {
    const people = useMemo(
        () => [
            {
                id: profile.profileId,
                displayName: profile.displayName,
                handle: getProfileDisplayHandle(profile),
                avatarUrl: profile.pfp,
                bio: profile.bio ? (
                    <BioMarkup source={profile.source} profile={profile}>
                        {profile.bio}
                    </BioMarkup>
                ) : undefined,
            },
        ],
        [profile],
    );

    // signed out: following needs a session, so sign in here instead of leaving the page
    return <RelevantPeopleCardUI people={people} onFollow={() => openLoginModal({ source: profile.source })} />;
});
