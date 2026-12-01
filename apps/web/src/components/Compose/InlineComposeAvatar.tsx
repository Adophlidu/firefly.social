'use client';

import { Source } from '@dimensiondev/enums';
import { memo } from 'react';

import { ProfileAvatar } from '#/components/ProfileAvatar.js';
import { useCurrentProfile, useCurrentProfileFirstAvailable } from '#/hooks/useCurrentProfile.js';
import { useFireflyLensProfileStore } from '#/store/useProfileStore/useFireflyLensProfileStore.js';

interface InlineComposeAvatarProps {
    /** Shows the Firefly Lens account, which a Take publishes as by default. */
    fireflyLens?: boolean;
    /** Shows the user's current Lens account, for a Take they publish from it. */
    lens?: boolean;
}

export const InlineComposeAvatar = memo(function InlineComposeAvatar({ fireflyLens, lens }: InlineComposeAvatarProps) {
    const firstProfile = useCurrentProfileFirstAvailable();
    const fireflyLensProfile = useFireflyLensProfileStore.use.currentProfile();
    const lensProfile = useCurrentProfile(Source.Lens);
    const profile = fireflyLens ? fireflyLensProfile : lens ? lensProfile : firstProfile;
    if (!profile) return null;
    return (
        <div className="shrink-0">
            <ProfileAvatar profile={profile} size={40} enableSourceIcon={false} />
        </div>
    );
});
