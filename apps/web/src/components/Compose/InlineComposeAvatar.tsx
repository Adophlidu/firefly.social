'use client';

import { memo } from 'react';

import { ProfileAvatar } from '#/components/ProfileAvatar.js';
import { useCurrentProfileFirstAvailable } from '#/hooks/useCurrentProfile.js';
import { useFireflyLensProfileStore } from '#/store/useProfileStore/useFireflyLensProfileStore.js';

interface InlineComposeAvatarProps {
    /** Shows the Firefly Lens account, which a Take publishes as. */
    fireflyLens?: boolean;
}

export const InlineComposeAvatar = memo(function InlineComposeAvatar({ fireflyLens }: InlineComposeAvatarProps) {
    const firstProfile = useCurrentProfileFirstAvailable();
    const fireflyLensProfile = useFireflyLensProfileStore.use.currentProfile();
    const profile = fireflyLens ? fireflyLensProfile : firstProfile;
    if (!profile) return null;
    return (
        <div className="shrink-0">
            <ProfileAvatar profile={profile} size={40} enableSourceIcon={false} />
        </div>
    );
});
