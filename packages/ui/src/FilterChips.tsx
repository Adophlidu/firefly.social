import { cn } from '@dimensiondev/utils/cn';
import {
    type ComponentPropsWithoutRef,
    type ElementType,
    type HTMLProps,
    memo,
    type PropsWithChildren,
    type ReactNode,
    type Ref,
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

export type FilterChipSize = 'md' | 'sm';
export type FilterChipShape = 'default' | 'pill';

export type FilterChipProps<E extends ElementType = 'button'> = {
    selected: boolean;
    /** Element to render as, such as an app's Link component. Not `as`, which Next's Link already uses. */
    component?: E;
    /** `md` (default) is 32px; `sm` is 24px. Ignored when `shape="pill"`. */
    size?: FilterChipSize;
    /** `pill` is a 28px fully-rounded chip (token Feeds / Holders / Transactions). */
    shape?: FilterChipShape;
    /**
     * Stretch the hit area to 44px tall without changing the visible chip
     * (HomeTab source pills on mobile).
     */
    touchTarget?: boolean;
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
    size = 'md',
    shape = 'default',
    touchTarget = false,
    className,
    children,
    ref,
    ...rest
}: FilterChipProps<E>) {
    const Component = (component ?? 'button') as ElementType;
    const isLink = !!component;
    const isPill = shape === 'pill';

    return (
        <Component
            type={component ? undefined : 'button'}
            {...rest}
            ref={ref}
            aria-pressed={isLink ? undefined : selected}
            aria-current={isLink && selected ? 'page' : undefined}
            className={cn(
                'flex items-center transition-colors',
                isPill
                    ? 'h-7 min-w-10 justify-center rounded-full px-3 text-xs font-medium leading-none'
                    : size === 'sm'
                      ? 'h-6 rounded-md px-1.5 text-xs'
                      : 'h-8 rounded-md px-3 text-base',
                selected ? 'bg-highlight text-white' : 'bg-thirdMain text-second',
                // 32px to the eye, the row's full 44px to a thumb (#11829 M4).
                touchTarget
                    ? "max-md:relative max-md:after:absolute max-md:after:-inset-y-1.5 max-md:after:inset-x-0 max-md:after:content-['']"
                    : undefined,
                className,
            )}
        >
            {children}
        </Component>
    );
}
