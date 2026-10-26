'use client';

import { cn } from '@dimensiondev/utils/cn';
import { type HTMLAttributes, memo } from 'react';

export interface CardSurfaceProps extends HTMLAttributes<HTMLElement> {
    /** Renders the card as an external link opened in a new tab. */
    href?: string;
    /** Shows the hover lift; defaults to true when `href` is set. */
    interactive?: boolean;
    /** Pulses the card while its content loads. */
    pending?: boolean;
    /** Stretch to the parent width. Default is the chat card max width (`max-w-md`). */
    fullWidth?: boolean;
}

/** Bordered, rounded surface shared by the chat entity cards. Spacing is left to the caller. */
export const CardSurface = memo(function CardSurface({
    href,
    interactive = Boolean(href),
    pending,
    fullWidth = false,
    className,
    children,
    ...rest
}: CardSurfaceProps) {
    const classes = cn(
        'border-line bg-lightBg block min-w-0 overflow-hidden rounded-2xl border',
        fullWidth ? 'w-full' : 'max-w-md',
        {
            'hover:border-secondaryLine transition-[border-color,box-shadow] duration-200 hover:shadow-[0_4px_16px_rgb(0_0_0/0.06)]':
                interactive,
            'animate-pulse': Boolean(pending),
        },
        className,
    );

    if (href) {
        return (
            <a {...rest} href={href} target="_blank" rel="noopener noreferrer" className={classes}>
                {children}
            </a>
        );
    }

    return (
        <div {...rest} className={classes}>
            {children}
        </div>
    );
});
