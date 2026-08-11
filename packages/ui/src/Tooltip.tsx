'use client';

import '#/Tooltip.css';

import { classNames } from '@dimensiondev/utils/classNames';
import { getMobileDevice } from '@dimensiondev/utils/getMobileDevice';
import TippyComponent, { type TippyProps } from '@tippyjs/react';
import { type ForwardRefExoticComponent, memo, type ReactElement, type ReactNode } from 'react';

// TippyComponent's inferred type differs depending on the consuming app's moduleResolution
// setting (bundler vs node here) -- cast to the concrete component type explicitly rather
// than deriving it from a `.default` property that only exists under some resolutions.
const Tippy = TippyComponent as unknown as ForwardRefExoticComponent<TippyProps>;

const IS_MOBILE_DEVICE = getMobileDevice() !== 'unknown';

export interface TooltipProps extends Omit<TippyProps, 'children'> {
    content: ReactNode;
    withDelay?: boolean;
    children: ReactElement;
}

export const Tooltip = memo<TooltipProps>(function Tooltip({
    children,
    content,
    placement = 'right',
    withDelay = false,
    ...props
}) {
    // disable tooltips on mobile devices
    if (IS_MOBILE_DEVICE && !props.touch) return children;
    if (!content) return children;

    return (
        <Tippy
            placement={placement}
            duration={0}
            delay={[withDelay ? 500 : 0, 0]}
            content={<span>{content}</span>}
            trigger="mouseenter"
            {...props}
            className={classNames('hidden !rounded-lg !text-xs !leading-6 tracking-wide sm:block', props.className)}
        >
            {children}
        </Tippy>
    );
});
