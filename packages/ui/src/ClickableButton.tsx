'use client';

import { LoadingIcon, type LoadingIconSize } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { type ButtonHTMLAttributes, type DetailedHTMLProps, memo } from 'react';

export interface ClickableButtonProps extends DetailedHTMLProps<
    ButtonHTMLAttributes<HTMLButtonElement>,
    HTMLButtonElement
> {
    enableDefault?: boolean;
    enablePropagate?: boolean;
    enableOutline?: boolean;
    loading?: boolean;
    onlyLoading?: boolean;
    loadingSize?: LoadingIconSize;
}

export const ClickableButton = memo(function ClickableButton({
    enableDefault = false,
    enablePropagate = false,
    enableOutline = false,
    loading = false,
    onlyLoading = false,
    loadingSize = 'md',
    children,
    ref,
    onClick,
    ...props
}: ClickableButtonProps) {
    return (
        <button
            role="button"
            {...props}
            disabled={props.disabled || loading}
            className={cn(
                {
                    'outline-none': !enableOutline,
                    'disabled:cursor-not-allowed disabled:opacity-50': !!props.disabled || loading,
                    'flex items-center justify-center gap-1': loading,
                },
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
