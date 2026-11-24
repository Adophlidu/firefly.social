'use client';

import type { TippyProps } from '@tippyjs/react';
import { memo } from 'react';

import { LazyTippy } from '#/LazyTippy.js';

export type InteractiveTippyProps = TippyProps;

export const InteractiveTippy = memo<InteractiveTippyProps>(function InteractiveTippy({ children, ...rest }) {
    return (
        <LazyTippy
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
        </LazyTippy>
    );
});
