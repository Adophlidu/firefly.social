'use client';

import { LoadingIcon, type LoadingIconSize } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { type ButtonHTMLAttributes, type DetailedHTMLProps, memo } from 'react';

import { type TouchTarget, touchTargetClassName } from '#/touchTargetClassName.js';

export interface ClickableButtonProps extends DetailedHTMLProps<
    ButtonHTMLAttributes<HTMLButtonElement>,
    HTMLButtonElement
> {
    enableDefault?: boolean;
    enablePropagate?: boolean;
    /** Keep the browser outline and skip the built-in focus ring, for a button that draws its own focus style. */
    enableOutline?: boolean;
    loading?: boolean;
    onlyLoading?: boolean;
    loadingSize?: LoadingIconSize;
    /**
     * Below `md`, stretch the hit area to at least 44×44 (`'compact'`: 32×32) without changing the visible
     * button, for small text or glyph buttons. Keep neighbouring hit areas from overlapping.
     */
    touchTarget?: TouchTarget;
}

export const ClickableButton = memo(function ClickableButton({
    enableDefault = false,
    enablePropagate = false,
    enableOutline = false,
    loading = false,
    onlyLoading = false,
    loadingSize = 'md',
    touchTarget,
    children,
    ref,
    onClick,
    ...props
}: ClickableButtonProps) {
    return (
        <button
            {...props}
            disabled={props.disabled || loading}
            className={cn(
                {
                    // Keyboard focus shows a ring instead of the browser outline; a caller's ring classes win.
                    // Full-strength highlight keeps the ring above 3:1 in both themes (WCAG 1.4.11).
                    'focus-visible:ring-highlight outline-none focus-visible:ring-2': !enableOutline,
                    'disabled:cursor-not-allowed disabled:opacity-50': !!props.disabled || loading,
                    'flex items-center justify-center gap-1': loading,
                },
                touchTargetClassName(touchTarget),
                props.className,
            )}
            ref={ref}
            onClick={(event) => {
                if (props.disabled || loading) return;
                if (!enableDefault && props.type !== 'submit') event.preventDefault();
                if (!enablePropagate && props.type !== 'submit') event.stopPropagation();
                onClick?.(event);
            }}
        >
            {loading ? (
                <>
                    {onlyLoading ? null : children}
                    <LoadingIcon size={loadingSize} />
                </>
            ) : (
                children
            )}
        </button>
    );
});
