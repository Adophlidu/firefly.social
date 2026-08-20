'use client';

import { useDetectOverflow } from '@dimensiondev/hooks/useDetectOverflow';
import { classNames } from '@dimensiondev/utils/classNames';
import TippyComponent, { type TippyProps } from '@tippyjs/react';
import { cloneElement, type ForwardRefExoticComponent, memo, type ReactElement, type ReactNode } from 'react';

// TippyComponent's inferred type differs depending on the consuming app's moduleResolution
// setting (bundler vs node here) -- cast to the concrete component type explicitly rather
// than deriving it from a `.default` property that only exists under some resolutions.
const Tippy = TippyComponent as unknown as ForwardRefExoticComponent<TippyProps>;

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
        <Tippy
            content={rest.content}
            className={classNames(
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
        </Tippy>
    );
});
