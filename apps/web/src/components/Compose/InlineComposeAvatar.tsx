'use client';

import { memo } from 'react';

import { ProfileAvatar } from '#/components/ProfileAvatar.js';
import { useCurrentProfileFirstAvailable } from '#/hooks/useCurrentProfile.js';

export const InlineComposeAvatar = memo(function InlineComposeAvatar() {
    const profile = useCurrentProfileFirstAvailable();
    if (!profile) return null;
    return (
        <div className="shrink-0">
            <ProfileAvatar profile={profile} size={40} enableSourceIcon={false} />
        </div>
    );
});
