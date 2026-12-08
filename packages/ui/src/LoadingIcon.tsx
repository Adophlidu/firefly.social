import { LoaderIcon } from '@dimensiondev/icons/LoaderIcon';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { type HTMLProps, memo } from 'react';

/** Spinner sizes, see /ui/guidelines/loading: sm inline and in buttons, md rows and inputs, lg cards and sections, xl full pages. */
export type LoadingIconSize = 'sm' | 'md' | 'lg' | 'xl';

const LOADING_ICON_SIZE: Record<LoadingIconSize, number> = {
    sm: 16,
    md: 20,
    lg: 24,
    xl: 32,
};

export interface LoadingIconProps extends Omit<HTMLProps<SVGElement>, 'size'> {
    /** A step from the scale. A number only when the spinner must fill a fixed slot, such as an avatar overlay. */
    size?: LoadingIconSize | number;
    animate?: boolean;
}

function resolveLoadingIconSize(size: LoadingIconSize | number) {
    return typeof size === 'number' ? size : LOADING_ICON_SIZE[size];
}

export const LoadingIcon = memo(function LoadingIcon({
    size = 'lg',
    animate = true,
    className,
    'aria-label': ariaLabel,
    ...rest
}: LoadingIconProps) {
    const pixels = resolveLoadingIconSize(size);
    return (
        <LoaderIcon
            {...rest}
            width={pixels}
            height={pixels}
            className={cn('shrink-0', animate ? 'animate-spin motion-reduce:animate-none' : '', className)}
            role="status"
            aria-label={ariaLabel ?? t`Loading`}
            // Christmas skin hook: the arc turns into a slowly turning snow crystal (FestiveChrome.css).
            data-festive="spinner"
        />
    );
});
