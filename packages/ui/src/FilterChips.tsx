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

export type FilterChipSize = 'md' | 'sm' | 'source' | 'category' | 'token' | 'bracket';
export type FilterChipShape = 'default' | 'pill';

export type FilterChipProps<E extends ElementType = 'button'> = {
    selected: boolean;
    /** Element to render as, such as an app's Link component. Not `as`, which Next's Link already uses. */
    component?: E;
    /**
     * Size variants match pre-#12653 call-site classes (colours live on selected/unselected):
     * `md` h-8 px-3 text-base; `sm` h-6 px-1.5 text-xs leading-6;
     * `source` h-8 px-3 text-xs (HomeTab/SourceNav; selected adds font-bold); `category` h-[30px] px-1.5 text-xs;
     * `token` h-6 rounded-lg px-1.5 text-sm font-medium leading-6;
     * `bracket` rounded-lg px-3 py-1.5 text-sm font-bold (32px). Ignored when `shape="pill"`.
     */
    size?: FilterChipSize;
    /** `pill` is a 28px fully-rounded chip (h-7 rounded-full …). */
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

/** Exact pre-#12653 size/shape class sets (colours are separate). */
const SIZE: Record<FilterChipSize, string> = {
    md: 'h-8 rounded-md px-3 text-base',
    sm: 'h-6 rounded-md px-1.5 text-xs leading-6',
    source: 'h-8 rounded-md px-3 text-xs',
    category: 'h-[30px] rounded-md px-1.5 text-xs',
    // SearchTokenResults: rounded-lg (pre-#12653), not rounded-md.
    token: 'h-6 rounded-lg px-1.5 text-sm font-medium leading-6',
    // PredictionBracketRoundTabs: rounded-lg px-3 py-1.5 text-sm font-bold (pre-#12653).
    bracket: 'rounded-lg px-3 py-1.5 text-sm font-bold',
};

const PILL = 'h-7 min-w-10 shrink-0 justify-center gap-1.5 rounded-full px-3 text-xs font-medium leading-none';

/**
 * A toggle chip that narrows a list. Renders a button by default, or any link through `component`.
 * Selected: bg-highlight text-white (source size also font-bold); unselected: bg-thirdMain text-second.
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
                isPill ? PILL : SIZE[size],
                selected
                    ? cn('bg-highlight text-white', !isPill && size === 'source' ? 'font-bold' : undefined)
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
