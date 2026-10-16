'use client';

import { useHover } from '@dimensiondev/hooks/useHover';
import { VolumeIcon } from '@dimensiondev/icons/VolumeIcon';
import { VolumeOffIcon } from '@dimensiondev/icons/VolumeOffIcon';
import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo, useMemo, useRef } from 'react';

enum MuteLabel {
    Mute = 'Mute',
    Unmute = 'Unmute',
    Muted = 'Muted',
}

export interface ToggleMutedButtonProps extends Omit<ClickableButtonProps, 'children'> {
    loading: boolean;
    isMuted: boolean;
    variant?: 'text' | 'icon';
}

export const ToggleMutedButton = memo(function ToggleMutedButton({
    loading,
    isMuted,
    className,
    variant = 'text',
    ref,
    ...rest
}: ToggleMutedButtonProps) {
    const hoverRef = useRef<HTMLButtonElement>(null!);
    const isHover = useHover(hoverRef);
    const buttonState = isHover ? MuteLabel.Unmute : MuteLabel.Muted;

    const buttonText = useMemo(() => {
        if (variant === 'icon') {
            if (isMuted) return <VolumeIcon className="size-4 shrink-0" />;
            return <VolumeOffIcon className="size-4 shrink-0" />;
        }
        if (isMuted) {
            if (loading) return <Trans>Unmuting...</Trans>;
            return isHover ? <Trans>Unmute</Trans> : <Trans>Muted</Trans>;
        }
        return loading ? <Trans>Muting...</Trans> : <Trans>Mute</Trans>;
    }, [isHover, isMuted, loading, variant]);

    const variantClassName = {
        text: 'min-w-[112px]',
        icon: 'w-8 max-w-8',
    }[variant];

    return (
        <ClickableButton
            ref={hoverRef}
            className={classNames(
                'border-danger text-medium flex h-8 items-center justify-center rounded-full font-semibold transition-all',
                buttonState === MuteLabel.Muted ? 'border' : '',
                buttonState === MuteLabel.Unmute ? 'border-danger border border-opacity-50' : '',
                isMuted ? 'bg-danger text-white' : 'text-danger',
                className,
                variantClassName,
            )}
            {...rest}
            disabled={loading}
        >
            {buttonText}
        </ClickableButton>
    );
});
