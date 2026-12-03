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

export type FilterChipsGap = 'default' | 'loose';

export interface FilterChipsProps extends PropsWithChildren, HTMLProps<HTMLDivElement> {
    /**
     * `default` is `gap-2` (8px). `loose` is pre-#12653 CommunityTypeTab spacing
     * (`gap-x-2 space-x-2` → 16px between chips).
     */
    gap?: FilterChipsGap;
}

const GAP: Record<FilterChipsGap, string> = {
    default: 'gap-2',
    loose: 'gap-x-2 space-x-2',
};

/** Horizontal strip of filter chips. See /ui/guidelines/tabs. */
export const FilterChips = memo(function FilterChips({
    className,
    children,
    gap = 'default',
    ...rest
}: FilterChipsProps) {
    return (
        <div className={cn('flex', GAP[gap], className)} {...rest}>
            {children}
        </div>
    );
});

export type FilterChipShape = 'default' | 'pill';

export type FilterChipProps<E extends ElementType = 'button'> = {
    selected: boolean;
    /** Element to render as, such as an app's Link component. Not `as`, which Next's Link already uses. */
    component?: E;
    /** `pill` is a 28px fully-rounded chip (h-7 rounded-full …). Default is h-8 rounded-md px-3 text-xs. */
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

/** Former SourceNav / HomeTab `source` size — the one sitewide chip size. */
const DEFAULT_SIZE = 'h-8 rounded-md px-3 text-xs';
const PILL = 'h-7 min-w-10 shrink-0 justify-center gap-1.5 rounded-full px-3 text-xs font-medium leading-none';

/**
 * A toggle chip that narrows a list. Renders a button by default, or any link through `component`.
 * Selected: bg-highlight text-white font-bold; unselected: bg-thirdMain text-second.
 */
export function FilterChip<E extends ElementType = 'button'>({
    selected,
    component,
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
                isPill ? PILL : DEFAULT_SIZE,
                selected
                    ? cn('bg-highlight text-white', !isPill ? 'font-bold' : undefined)
                    : 'bg-thirdMain text-second',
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
