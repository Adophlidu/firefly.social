'use client';

import '#/Tooltip.css';

import { cn } from '@dimensiondev/utils/cn';
import { getMobileDevice } from '@dimensiondev/utils/getMobileDevice';
import type { TippyProps } from '@tippyjs/react';
import { memo, type ReactElement, type ReactNode } from 'react';

import { LazyTippy } from '#/LazyTippy.js';
import { tooltipFocusPlugin } from '#/tooltipFocusPlugin.js';

const IS_MOBILE_DEVICE = getMobileDevice() !== 'unknown';

/** The default skin: hidden on touch/no-hover devices, dark rounded box, small wide-tracked text. */
const DEFAULT_BOX_CLASS = '[@media(hover:none)]:hidden !rounded-lg !text-xs !leading-6 tracking-wide';

export interface TooltipProps extends Omit<TippyProps, 'children'> {
    content: ReactNode;
    withDelay?: boolean;
    children: ReactElement;
    /**
     * Drop the built-in skin so the tooltip box is styled entirely by `className`.
     *
     * The default skin gates visibility behind `hidden … sm:block`, which never matches
     * inside a narrow (< 640px) embed such as the wallet iframe, and its `!rounded-lg
     * !text-xs !leading-6` rules are `!important` -- a caller cannot override them from
     * `className`, so opting out has to take the whole skin with it.
     *
     * Defaults to `false`, which renders exactly as before.
     */
    alwaysVisible?: boolean;
    /**
     * Keep the tooltip on touch devices instead of rendering `children` bare.
     *
     * Defaults to `false`, which preserves the mobile early return.
     */
    enableOnMobile?: boolean;
}

export const Tooltip = memo<TooltipProps>(function Tooltip({
    children,
    content,
    placement = 'right',
    withDelay = false,
    alwaysVisible = false,
    enableOnMobile = false,
    ...props
}) {
    // disable tooltips on mobile devices
    if (IS_MOBILE_DEVICE && !props.touch && !enableOnMobile) return children;
    if (!content) return children;

    return (
        <LazyTippy
            placement={placement}
            duration={0}
            delay={[withDelay ? 500 : 0, 0]}
            content={<span>{content}</span>}
            trigger="mouseenter"
            {...props}
            plugins={[...(props.plugins ?? []), tooltipFocusPlugin]}
            className={cn(alwaysVisible ? undefined : DEFAULT_BOX_CLASS, props.className)}
        >
            {children}
        </LazyTippy>
    );
});
