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

import { FilterChipsIndicator } from '#/FilterChipsIndicator.js';

export type FilterChipsGap = 'default' | 'loose';

export interface FilterChipsProps extends PropsWithChildren, HTMLProps<HTMLDivElement> {
    /**
     * `default` is `gap-2` (8px). `loose` is pre-#12653 CommunityTypeTab spacing
     * (`gap-x-2 space-x-2` → 16px between chips).
     */
    gap?: FilterChipsGap;
    /**
     * The selected block travels between chips as a stretched bubble instead of switching in place.
     * On by default; it only engages while exactly one chip is selected.
     */
    animated?: boolean;
}

const GAP: Record<FilterChipsGap, string> = {
    default: 'gap-2',
    loose: 'gap-x-2 space-x-2',
};

/**
 * Horizontal strip of filter chips. See /ui/guidelines/tabs. Chips keep their width, so a strip that
 * can run out of room needs `no-scrollbar min-w-0 overflow-x-auto` (SourceNav has it built in).
 */
export const FilterChips = memo(function FilterChips({
    className,
    children,
    gap = 'default',
    animated = true,
    ...rest
}: FilterChipsProps) {
    return (
        <div
            className={cn('flex', GAP[gap], animated ? 'group/chips relative isolate' : undefined, className)}
            {...rest}
        >
            {children}
            {animated ? <FilterChipsIndicator /> : null}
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

/**
 * Former SourceNav / HomeTab `source` size — the one sitewide chip size. A chip never wraps or
 * shrinks: a row that runs out of room scrolls sideways instead (#12793).
 */
const DEFAULT_SIZE = 'h-8 shrink-0 whitespace-nowrap rounded-md px-3 text-xs';
/**
 * Inside an `animated` strip whose indicator is in place, the grey fill moves to a pseudo-element
 * under the indicator and the chip itself is transparent, so the indicator shows through every chip
 * it crosses while the labels stay on top.
 *
 * Background changes here must not use `transition-colors`: when `data-indicator-ready` flips on,
 * every chip goes `bg-*` → `bg-transparent` in one frame, and animating that made unselected chips
 * flash bright before the ::before grey settled.
 */
const UNDER_INDICATOR = cn(
    'group-data-[indicator-ready]/chips:relative group-data-[indicator-ready]/chips:bg-transparent',
    "group-data-[indicator-ready]/chips:before:absolute group-data-[indicator-ready]/chips:before:inset-0 group-data-[indicator-ready]/chips:before:content-['']",
    'group-data-[indicator-ready]/chips:before:-z-20 group-data-[indicator-ready]/chips:before:rounded-[inherit]',
    'group-data-[indicator-ready]/chips:before:bg-thirdMain',
);
const PILL =
    'h-7 min-w-10 shrink-0 justify-center whitespace-nowrap gap-1.5 rounded-full px-3 text-xs font-medium leading-none';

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
                // Color only: background is either static or owned by FilterChipsIndicator.
                'flex items-center transition-[color]',
                isPill ? PILL : DEFAULT_SIZE,
                selected
                    ? cn('bg-highlight text-white', !isPill ? 'font-bold' : undefined)
                    : 'bg-thirdMain text-second',
                UNDER_INDICATOR,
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
