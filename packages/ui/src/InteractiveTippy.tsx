'use client';

import TippyComponent, { type TippyProps } from '@tippyjs/react';
import { type ForwardRefExoticComponent, memo } from 'react';

// TippyComponent's inferred type differs depending on the consuming app's moduleResolution
// setting (bundler vs node here) -- cast to the concrete component type explicitly rather
// than deriving it from a `.default` property that only exists under some resolutions.
const Tippy = TippyComponent as unknown as ForwardRefExoticComponent<TippyProps>;

export type InteractiveTippyProps = TippyProps;

export const InteractiveTippy = memo<InteractiveTippyProps>(function InteractiveTippy({ children, ...rest }) {
    return (
        <Tippy
            appendTo={() => document.body}
            duration={300}
            delay={1000}
            arrow={false}
            trigger="mouseenter"
            hideOnClick
            interactive
            {...rest}
        >
            {children}
        </Tippy>
    );
});
