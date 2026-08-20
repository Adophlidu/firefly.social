'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { getMobileDevice } from '@dimensiondev/utils/getMobileDevice';
import TippyComponent, { type TippyProps } from '@tippyjs/react';
import { type ForwardRefExoticComponent, memo, type ReactElement, type ReactNode } from 'react';

// Same library/config as packages/ui/src/Tooltip.tsx (which apps/web and apps/wallet share) —
// kept as a local copy rather than a dependency on @dimensiondev/ui so this standalone app
// doesn't pull in that package's much larger surface just for this one primitive.
const Tippy = TippyComponent as unknown as ForwardRefExoticComponent<TippyProps>;

const IS_MOBILE_DEVICE = getMobileDevice() !== 'unknown';

export interface TooltipProps extends Omit<TippyProps, 'children'> {
    content: ReactNode;
    children: ReactElement;
}

export const Tooltip = memo<TooltipProps>(function Tooltip({ children, content, placement = 'top', ...props }) {
    if (IS_MOBILE_DEVICE && !props.touch) return children;
    if (!content) return children;

    return (
        <Tippy
            placement={placement}
            duration={0}
            delay={[0, 0]}
            content={<span>{content}</span>}
            trigger="mouseenter"
            {...props}
            className={classNames('hidden !rounded-lg !text-xs !leading-6 tracking-wide sm:block', props.className)}
        >
            {children}
        </Tippy>
    );
});
