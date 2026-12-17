'use client';

import { type SocialSource, Source } from '@dimensiondev/enums';
import { memo } from 'react';

import { ProfileAvatar } from '#/components/ProfileAvatar.js';
import { Link } from '#/esm/Link.js';
import { getFireflyProfileUrl } from '#/helpers/getFireflyProfileUrl.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { useCurrentFireflyAccountUID } from '#/hooks/useCurrentFireflyAccountUID.js';
import { useCurrentProfile, useCurrentProfileFirstAvailable } from '#/hooks/useCurrentProfile.js';
import { useFireflyLensProfileStore } from '#/store/useProfileStore/useFireflyLensProfileStore.js';

interface InlineComposeAvatarProps {
    /** Shows the Firefly Lens account, which a Take publishes as by default. */
    fireflyLens?: boolean;
    /** Shows the user's current Lens account, for a Take they publish from it. */
    lens?: boolean;
    /** Shows the user's account on this platform, for a reply to one of its posts. */
    source?: SocialSource;
    /** Set false when rendered inside an outer button (e.g. the signed-out prompt). */
    linkable?: boolean;
}

export const InlineComposeAvatar = memo(function InlineComposeAvatar({
    fireflyLens,
    lens,
    source,
    linkable = true,
}: InlineComposeAvatarProps) {
    const firstProfile = useCurrentProfileFirstAvailable();
    const fireflyLensProfile = useFireflyLensProfileStore.use.currentProfile();
    const lensProfile = useCurrentProfile(Source.Lens);
    const sourceProfile = useCurrentProfile(source ?? Source.Lens);
    const currentUid = useCurrentFireflyAccountUID();
    const profile = fireflyLens
        ? fireflyLensProfile
        : lens
          ? lensProfile
          : source
            ? (sourceProfile ?? firstProfile)
            : firstProfile;
    if (!profile) return null;

    // A Firefly-created Lens account stands for the user's Firefly profile (ADR 0003).
    const href = fireflyLens && currentUid ? getFireflyProfileUrl(currentUid) : getProfileUrl(profile);
    const avatar = <ProfileAvatar profile={profile} size={40} enableSourceIcon={false} />;

    return (
        <div className="shrink-0" data-inline-compose-avatar="">
            {linkable && href ? (
                <Link href={href} className="block" aria-label={profile.displayName || profile.handle || undefined}>
                    {avatar}
                </Link>
            ) : (
                avatar
            )}
        </div>
    );
});
