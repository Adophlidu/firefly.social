'use client';

import { VolumeIcon } from '@dimensiondev/icons/VolumeIcon';
import { VolumeOffIcon } from '@dimensiondev/icons/VolumeOffIcon';
import type { ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { Trans } from '@lingui/react/macro';

import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import { getProfileDisplayHandle } from '#/helpers/getProfileDisplayHandle.js';
import { useIsProfileMuted } from '#/hooks/useIsProfileMuted.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

interface MuteProfileButtonProps extends Omit<ClickableButtonProps, 'children' | 'onToggle'> {
    profile: Profile;
    onConfirm?(): void;
    onBlock?(profile: Profile): Promise<boolean>;
    onToggle?(profile: Profile): Promise<boolean>;
}

export function MuteProfileButton({
    profile,
    ref,
    onConfirm,
    onBlock,
    onToggle,
    onClick,
    ...rest
}: MuteProfileButtonProps) {
    const muting = profile.viewerContext?.muting;
    const muted = useIsProfileMuted(profile.source, profile.profileId, muting, muting === undefined);

    return (
        <MenuButton
            {...rest}
            onClick={async (event) => {
                onClick?.(event);
                if (
                    process.env.NODE_ENV === 'development' &&
                    !muted &&
                    event.shiftKey &&
                    confirm('debug: block instead of mute?')
                ) {
                    onConfirm?.();
                    await onBlock?.(profile);
                    return;
                }
                if (!muted) {
                    const confirmed = await openAndWaitForCloseConfirmModal({
                        title: <Trans>Mute @{getProfileDisplayHandle(profile)}</Trans>,
                        variant: 'normal',
                        content: (
                            <div className="text-main">
                                <Trans>
                                    All posts from @{getProfileDisplayHandle(profile)} will be hidden from you
                                </Trans>
                            </div>
                        ),
                    });
                    if (!confirmed) return;
                    onConfirm?.();
                }
                await onToggle?.(profile);
            }}
            ref={ref}
        >
            {muted ? <VolumeIcon width={18} height={18} /> : <VolumeOffIcon width={18} height={18} />}
            <span className="font-bold leading-[22px] text-main">
                {muted ? (
                    <Trans>Unmute @{getProfileDisplayHandle(profile)}</Trans>
                ) : (
                    <Trans>Mute @{getProfileDisplayHandle(profile)}</Trans>
                )}
            </span>
        </MenuButton>
    );
}
