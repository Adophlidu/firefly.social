import { LoaderIcon } from '@dimensiondev/icons/LoaderIcon';
import { cn } from '@dimensiondev/utils/cn';
import { type HTMLProps, memo } from 'react';

export interface LoadingIconProps extends HTMLProps<SVGElement> {
    size?: number;
    animate?: boolean;
}

export const LoadingIcon = memo(function LoadingIcon({
    size = 24,
    animate = true,
    className,
    ...rest
}: LoadingIconProps) {
    return (
        <LoaderIcon
            {...rest}
            width={size}
            height={size}
            className={cn('shrink-0', animate ? 'animate-spin' : '', className)}
            role="status"
            aria-label="Loading"
        />
    );
});
