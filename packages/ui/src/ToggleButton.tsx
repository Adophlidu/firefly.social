'use client';

import { useHover } from '@dimensiondev/hooks/useHover';
import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode, useRef } from 'react';

export interface ToggleButtonProps extends ClickableButtonProps {
    active: boolean;
    /** `main` for follow/join toggles, `danger` for mute/block toggles. */
    tone?: 'main' | 'danger';
    variant?: 'text' | 'icon';
    /** Replaces the label while an active button is hovered, e.g. "Unfollow" over "Following". */
    hoverLabel?: ReactNode;
}

export const ToggleButton = memo<ToggleButtonProps>(function ToggleButton({
    active,
    tone = 'main',
    variant = 'text',
    hoverLabel,
    className,
    children,
    ...rest
}) {
    const hoverRef = useRef<HTMLButtonElement>(null!);
    const hovered = useHover(hoverRef);
    const showHoverLabel =
        variant === 'text' && active && hovered && hoverLabel !== undefined && !rest.disabled && !rest.loading;

    return (
        <ClickableButton
            onlyLoading
            {...rest}
            ref={hoverRef}
            className={cn(
                'text-medium flex h-8 items-center justify-center whitespace-nowrap font-bold transition-all',
                {
                    'min-w-[112px] rounded-lg px-5': variant === 'text',
                    'w-8 shrink-0 rounded-full': variant === 'icon',
                    'bg-main text-primaryBottom hover:opacity-80': tone === 'main' && !active,
                    'border-main text-main hover:border-danger hover:bg-danger/50 hover:text-danger border':
                        tone === 'main' && active,
                    'border-danger text-danger border': tone === 'danger' && !active,
                    'border-dangerSolid bg-dangerSolid border text-white hover:border-opacity-50':
                        tone === 'danger' && active,
                },
                className,
            )}
        >
            {showHoverLabel ? hoverLabel : children}
        </ClickableButton>
    );
});
