'use client';

import { useDetectOverflow } from '@dimensiondev/hooks/useDetectOverflow';
import { cn } from '@dimensiondev/utils/cn';
import type { TippyProps } from '@tippyjs/react';
import { cloneElement, memo, type ReactElement, type ReactNode } from 'react';

import { LazyTippy } from '#/LazyTippy.js';

type ChildrenRenderProps = (ref: (node: HTMLDivElement | null) => void) => ReactElement;

export interface TextOverflowTooltipProps extends Omit<TippyProps, 'ref' | 'title' | 'children'> {
    withDelay?: boolean;
    content?: ReactNode;

    children: ReactElement<any> | ChildrenRenderProps;
}

export const TextOverflowTooltip = memo(function TextOverflowTooltip({
    children,
    withDelay,
    className,
    ...rest
}: TextOverflowTooltipProps) {
    const [overflow, ref] = useDetectOverflow();
    const isRenderProp = typeof children === 'function';

    return (
        <LazyTippy
            content={rest.content}
            className={cn(
                'hidden !rounded-lg !text-xs !leading-6 tracking-wide',
                overflow ? 'sm:block' : 'hidden',
                className,
            )}
            // disable tooltip by setting very large delay.
            delay={overflow ? [withDelay ? 500 : 0, 0] : [1000_000_000, 0]}
            {...rest}
        >
            {isRenderProp
                ? (children as ChildrenRenderProps)(ref)
                : cloneElement(children as ReactElement, {
                      ...children.props,
                      ref,
                      'data-overflow': overflow,
                  })}
        </LazyTippy>
    );
});
