'use client';

import { VolumeIcon } from '@dimensiondev/icons/VolumeIcon';
import { VolumeOffIcon } from '@dimensiondev/icons/VolumeOffIcon';
import { ToggleButton, type ToggleButtonProps } from '@dimensiondev/ui/ToggleButton';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

interface ToggleMutedButtonProps extends Omit<ToggleButtonProps, 'active' | 'tone' | 'hoverLabel' | 'children'> {
    isMuted: boolean;
}

export const ToggleMutedButton = memo(function ToggleMutedButton({
    isMuted,
    variant = 'text',
    ...rest
}: ToggleMutedButtonProps) {
    if (variant === 'icon') {
        return (
            <ToggleButton {...rest} active={isMuted} tone="danger" variant="icon">
                {isMuted ? <VolumeIcon className="size-4 shrink-0" /> : <VolumeOffIcon className="size-4 shrink-0" />}
            </ToggleButton>
        );
    }
    return (
        <ToggleButton {...rest} active={isMuted} tone="danger" hoverLabel={<Trans>Unmute</Trans>}>
            {isMuted ? <Trans>Muted</Trans> : <Trans>Mute</Trans>}
        </ToggleButton>
    );
});
