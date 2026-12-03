import { cn } from '@dimensiondev/utils/cn';
import {
    type ComponentPropsWithoutRef,
    type ElementType,
    type HTMLProps,
    type PropsWithChildren,
    type ReactNode,
    type Ref,
    memo,
} from 'react';

export interface FilterChipsProps extends PropsWithChildren, HTMLProps<HTMLDivElement> {}

/** Horizontal strip of filter chips. See /ui/guidelines/tabs. */
export const FilterChips = memo(function FilterChips({ className, children, ...rest }: FilterChipsProps) {
    return (
        <div className={cn('flex gap-2', className)} {...rest}>
            {children}
        </div>
    );
});

export type FilterChipProps<E extends ElementType = 'button'> = {
    selected: boolean;
    /** Element to render as, such as an app's Link component. Not `as`, which Next's Link already uses. */
    component?: E;
    className?: string;
    children?: ReactNode;
    ref?: Ref<HTMLElement>;
} & Omit<ComponentPropsWithoutRef<E>, 'component' | 'className' | 'children' | 'ref'>;

/**
 * A toggle chip that narrows a list. Renders a button by default, or any link through `component`.
 * Selected: bg-highlight text-white; unselected: bg-thirdMain text-second.
 */
export function FilterChip<E extends ElementType = 'button'>({
    selected,
    component,
    className,
    children,
    ref,
    ...rest
}: FilterChipProps<E>) {
    const Component = (component ?? 'button') as ElementType;
    const isLink = !!component;

    return (
        <Component
            type={component ? undefined : 'button'}
            {...rest}
            ref={ref}
            aria-pressed={isLink ? undefined : selected}
            aria-current={isLink && selected ? 'page' : undefined}
            className={cn(
                'flex h-8 items-center rounded-md px-3 text-base transition-colors',
                selected ? 'bg-highlight text-white' : 'bg-thirdMain text-second',
                className,
            )}
        >
            {children}
        </Component>
    );
}
