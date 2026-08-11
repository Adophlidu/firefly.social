'use client';

import MuteIcon from '@dimensiondev/assets/mute.svg';
import UnmuteIcon from '@dimensiondev/assets/unmute.svg';
import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { classNames } from '@dimensiondev/utils';
import { memo, type ReactNode, useMemo, useRef } from 'react';
import { useHover } from 'usehooks-ts';

enum MuteLabel {
    Mute = 'Mute',
    Unmute = 'Unmute',
    Muted = 'Muted',
}

export interface ToggleMutedButtonProps extends Omit<ClickableButtonProps, 'children'> {
    loading: boolean;
    isMuted: boolean;
    variant?: 'text' | 'icon';
    muteLabel: ReactNode;
    mutingLabel: ReactNode;
    unmuteLabel: ReactNode;
    unmutingLabel: ReactNode;
    mutedLabel: ReactNode;
}

export const ToggleMutedButton = memo(function ToggleMutedButton({
    loading,
    isMuted,
    className,
    variant = 'text',
    muteLabel,
    mutingLabel,
    unmuteLabel,
    unmutingLabel,
    mutedLabel,
    ref,
    ...rest
}: ToggleMutedButtonProps) {
    const hoverRef = useRef<HTMLButtonElement>(null!);
    const isHover = useHover(hoverRef);
    const buttonState = isHover ? MuteLabel.Unmute : MuteLabel.Muted;

    const buttonText = useMemo(() => {
        if (variant === 'icon') {
            if (isMuted) return <UnmuteIcon className="size-4 shrink-0" />;
            return <MuteIcon className="size-4 shrink-0" />;
        }
        if (isMuted) {
            if (loading) return unmutingLabel;
            return isHover ? unmuteLabel : mutedLabel;
        }
        return loading ? mutingLabel : muteLabel;
    }, [isHover, isMuted, loading, variant, muteLabel, mutingLabel, unmuteLabel, unmutingLabel, mutedLabel]);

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
                buttonState === MuteLabel.Unmute ? 'border-danger border-opacity-50 border' : '',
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
