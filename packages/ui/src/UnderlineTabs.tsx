'use client';

import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { cn } from '@dimensiondev/utils/cn';
import { handleTabReselect } from '@dimensiondev/utils/scrollTabListToTop';
import { t } from '@lingui/core/macro';
import {
    type ComponentPropsWithoutRef,
    createContext,
    type ElementType,
    type HTMLProps,
    type MouseEvent,
    type PropsWithChildren,
    type ReactNode,
    type Ref,
    useContext,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
} from 'react';

import { useScrollArrows } from '#/useScrollArrows.js';

export type UnderlineTabsSize = 'md' | 'lg';

export interface UnderlineTabsProps extends PropsWithChildren<Omit<HTMLProps<HTMLDivElement>, 'size'>> {
    isStickyOffset?: boolean;
    /** Pin the bar under the page header. Turn it off for tabs inside content, which position themselves. */
    sticky?: boolean;
    /** Active tab in the brand highlight colour; `false` uses the main text colour. */
    branded?: boolean;
    /** `lg` for page-level navigation, `md` for tabs inside content. */
    size?: UnderlineTabsSize;
}

interface UnderlineTabsContextValue {
    branded: boolean;
    size: UnderlineTabsSize;
}

const UnderlineTabsContext = createContext<UnderlineTabsContextValue>({ branded: true, size: 'lg' });

// template.tsx remounts route subtrees on every navigation, discarding the strip's
// scroll position with the old DOM node. Carry it across the remount (keyed by the
// strip's first tab so different pages' strips don't bleed into each other), so the
// active-tab reveal starts from where the user left off instead of jumping to 0.
let lastStripScroll: { key: string; left: number } | null = null;

function resolveStripKey(element: HTMLElement | null) {
    return element?.querySelector('a')?.getAttribute('href') ?? '';
}

export function UnderlineTabs({
    className,
    children,
    isStickyOffset,
    sticky = true,
    branded = true,
    size = 'lg',
}: UnderlineTabsProps) {
    const navRef = useRef<HTMLElement>(null);
    const { hiddenLeft, hiddenRight, scrollBy, onScroll, refresh } = useScrollArrows(navRef);
    const contextValue = useMemo(() => ({ branded, size }), [branded, size]);

    // Restore before paint; the passive active-tab reveal in UnderlineTab then
    // animates from the restored position straight to the new active tab.
    useLayoutEffect(() => {
        const element = navRef.current;
        if (element && lastStripScroll?.key === resolveStripKey(element)) {
            element.scrollLeft = lastStripScroll.left;
        }
        return () => {
            if (element) {
                lastStripScroll = { key: resolveStripKey(element), left: element.scrollLeft };
            }
        };
    }, []);

    useEffect(() => {
        refresh();
    }, [children, refresh]);

    return (
        <UnderlineTabsContext.Provider value={contextValue}>
            <div
                className={cn(
                    'no-scrollbar border-line bg-primaryBottom flex w-full items-center overflow-x-auto overflow-y-hidden border-b px-3',
                    {
                        'sticky top-[var(--mobile-header-offset,54px)] z-30 transition-[top] duration-200 motion-reduce:transition-none md:top-0':
                            sticky,
                        'top-[calc(var(--mobile-header-offset,54px)-1px)]': sticky && !!isStickyOffset,
                    },
                    className,
                )}
            >
                <div className="relative flex min-w-0 grow">
                    <button
                        type="button"
                        className={cn(
                            'hover:text-highlight absolute left-0 top-0 z-10 flex h-full transform-gpu cursor-pointer items-center pr-4 duration-100',
                            hiddenLeft ? 'pointer-events-none opacity-0' : '',
                        )}
                        aria-label={t`Scroll tabs left`}
                        onClick={() => scrollBy('left')}
                    >
                        <span className="to-primaryBottom absolute left-0 top-0 h-full w-14 bg-gradient-to-l from-transparent to-55%" />
                        <span className="shadow-action border-line bg-primaryBottom relative flex size-5 shrink-0 items-center justify-center rounded-full border">
                            <ChevronLeftIcon className="relative h-2 w-auto shrink-0" />
                        </span>
                    </button>
                    <button
                        type="button"
                        className={cn(
                            'hover:text-highlight absolute right-0 top-0 z-10 flex h-full transform-gpu cursor-pointer items-center pl-4 duration-100',
                            hiddenRight ? 'pointer-events-none opacity-0' : '',
                        )}
                        aria-label={t`Scroll tabs right`}
                        onClick={() => scrollBy('right')}
                    >
                        <span className="to-primaryBottom absolute right-0 top-0 h-full w-14 bg-gradient-to-r from-transparent to-55%" />
                        <span className="shadow-action border-line bg-primaryBottom relative flex size-5 shrink-0 items-center justify-center rounded-full border">
                            <ChevronRightIcon className="relative h-2 w-auto shrink-0" />
                        </span>
                    </button>
                    <nav
                        ref={navRef}
                        className={cn(
                            'no-scrollbar flex min-w-0 grow gap-3 overflow-x-auto',
                            size === 'lg' ? 'text-xl' : 'text-base',
                        )}
                        aria-label="Tabs"
                        onScroll={onScroll}
                    >
                        {children}
                    </nav>
                </div>
            </div>
        </UnderlineTabsContext.Provider>
    );
}

/**
 * Scrolls a horizontal strip so `tab` sits in the middle, clamped to the strip's ends. Scrolling
 * the container (not scrollIntoView) never touches page scroll or outer scrollables.
 */
export function centerTabInStrip(tab: HTMLElement, container: HTMLElement) {
    // Measured from the rects, so it does not depend on which ancestor is the offsetParent.
    const offset = tab.getBoundingClientRect().left - container.getBoundingClientRect().left;
    const targetLeft = container.scrollLeft + offset - (container.clientWidth - tab.clientWidth) / 2;
    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
    const nextLeft = Math.max(0, Math.min(targetLeft, maxScroll));
    if (Math.abs(container.scrollLeft - nextLeft) > 1) {
        container.scrollTo({ left: nextLeft, behavior: 'smooth' });
    }
}

export interface UnderlineTabClassNameOptions {
    /** `'data-state'` styles from the element's `data-state="active"`, as TabBarItem publishes it. */
    active: boolean | 'data-state';
    branded?: boolean;
    size?: UnderlineTabsSize;
}

// Literal strings so Tailwind can see every class.
const ACTIVE_CLASS_NAME = {
    branded: 'border-highlight text-highlight',
    neutral: 'border-main text-main',
};
const DATA_STATE_ACTIVE_CLASS_NAME = {
    branded: 'data-[state=active]:border-highlight data-[state=active]:text-highlight',
    neutral: 'data-[state=active]:border-main data-[state=active]:text-main',
};
const INACTIVE_CLASS_NAME = 'border-transparent text-third';

/** The one underline-tab look. For tab elements that cannot be an UnderlineTab, such as TabBarItem. */
export function getUnderlineTabClassName({ active, branded = true, size = 'lg' }: UnderlineTabClassNameOptions) {
    const tone = branded ? 'branded' : 'neutral';
    return cn(
        'active:bg-main/10 shrink-0 cursor-pointer whitespace-nowrap border-b-4 px-3 text-center font-bold',
        size === 'lg' ? 'h-[43px] leading-[43px] md:h-[60px] md:py-[18px] md:leading-6' : 'h-12 leading-[48px]',
        branded ? 'md:hover:text-highlight' : 'md:hover:text-main',
        active === true ? ACTIVE_CLASS_NAME[tone] : INACTIVE_CLASS_NAME,
        active === 'data-state' ? DATA_STATE_ACTIVE_CLASS_NAME[tone] : null,
    );
}

function useUnderlineTabs() {
    return useContext(UnderlineTabsContext);
}

export type UnderlineTabProps<E extends ElementType = 'button'> = {
    active: boolean;
    /** Element to render as, such as an app's Link component. Not `as`, which Next's Link already uses. */
    component?: E;
    className?: string;
    children?: ReactNode;
    ref?: Ref<HTMLElement>;
    /** Runs when the active tab is clicked again; defaults to scrolling its list to the top. */
    onReselect?: () => void;
} & Omit<ComponentPropsWithoutRef<E>, 'component' | 'className' | 'children' | 'ref'>;

export function UnderlineTab<E extends ElementType = 'button'>({
    active,
    component,
    className,
    children,
    ref,
    onReselect,
    ...rest
}: UnderlineTabProps<E>) {
    const { branded, size } = useUnderlineTabs();
    const innerRef = useRef<HTMLElement>(null);
    const Component = (component ?? 'button') as ElementType;

    useEffect(() => {
        // Navigation remounts the strip at scrollLeft 0 and controlled tabs change without
        // a click, so center the active tab whenever it becomes active.
        if (!active) return;
        const tab = innerRef.current;
        const container = tab?.closest('nav');
        if (!tab || !container) return;

        centerTabInStrip(tab, container);
        // A web font loading late widens the tabs and moves the active one off-centre, or off-screen.
        let cancelled = false;
        void document.fonts?.ready.then(() => {
            if (!cancelled) centerTabInStrip(tab, container);
        });
        return () => {
            cancelled = true;
        };
    }, [active]);

    return (
        <Component
            type={component ? undefined : 'button'}
            {...rest}
            ref={(node: HTMLElement | null) => {
                innerRef.current = node;
                if (typeof ref === 'function') ref(node);
                else if (ref) ref.current = node;
            }}
            onClick={(event: MouseEvent<HTMLElement>) => {
                (rest as { onClick?: (event: MouseEvent<HTMLElement>) => void }).onClick?.(event);
                if (active) handleTabReselect(event, onReselect);
            }}
            aria-current={active ? 'page' : undefined}
            className={cn(getUnderlineTabClassName({ active, branded, size }), className)}
        >
            {children}
        </Component>
    );
}
