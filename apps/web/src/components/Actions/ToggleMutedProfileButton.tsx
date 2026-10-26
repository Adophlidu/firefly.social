'use client';

import type { ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { ToggleMutedButton } from '#/components/Actions/ToggleMutedButton.js';
import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import { getProfileDisplayHandle } from '#/helpers/getProfileDisplayHandle.js';
import { useToggleMutedProfile } from '#/hooks/useToggleMutedProfile.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

interface Props extends Omit<ClickableButtonProps, 'children'> {
    profile: Profile;
    variant?: 'text' | 'icon';
    muted?: boolean;
}

export const ToggleMutedProfileButton = memo(function ToggleMutedProfileButton({ profile, muted, ...rest }: Props) {
    const isMuted = muted ?? profile.viewerContext?.muting ?? true;

    const [{ loading }, toggleMuted] = useToggleMutedProfile(profile.source);

    const onToggle = async () => {
        if (!isMuted) {
            const confirmed = await openAndWaitForCloseConfirmModal({
                title: <Trans>Mute @{getProfileDisplayHandle(profile)}</Trans>,
                content: (
                    <div className="text-main">
                        <Trans>Confirm you want to mute @{getProfileDisplayHandle(profile)}?</Trans>
                    </div>
                ),
            });
            if (!confirmed) return;
        }
        return toggleMuted(profile, isMuted);
    };

    return <ToggleMutedButton {...rest} isMuted={isMuted} loading={loading} onClick={onToggle} />;
});
