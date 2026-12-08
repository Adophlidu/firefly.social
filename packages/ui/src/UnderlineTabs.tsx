'use client';

import { useThrottledCallback } from '@dimensiondev/hooks/useThrottledCallback';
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
    type UIEvent,
    useCallback,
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
    /** Rendered after the tabs, outside the scrolling strip (e.g. a filter button for the active tab). */
    trailing?: ReactNode;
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

const ACTIVE_TAB_SELECTOR = '[aria-current="page"], [data-state="active"]';

// The same remount also swaps the active tab without a transition: the old strip is gone before the
// new one paints. Remember which tab was active so the new strip can replay the underline's move.
let lastStripActive: { key: string; index: number; time: number } | null = null;
const REPLAY_WINDOW_MS = 1500;
const UNDERLINE_EXIT_MS = 150;
const UNDERLINE_ENTER_MS = 200;

/**
 * Identifies a strip by its labels. Links are no use here: they can follow app state (the search
 * tabs' links change with the source), which made two renders of one strip look like different strips.
 */
function resolveStripLabels(nav: HTMLElement) {
    return Array.from(nav.children, (child) => child.textContent ?? '').join('|');
}

function resolveActiveIndex(nav: HTMLElement) {
    return Array.from(nav.children).findIndex(
        (child) => child.matches(ACTIVE_TAB_SELECTOR) || !!child.querySelector(ACTIVE_TAB_SELECTOR),
    );
}

function resolveTabElement(child: Element | undefined) {
    if (!child) return null;
    return child.matches('a, button') ? child : child.querySelector('a, button');
}

function animateUnderline(tab: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions) {
    const animation = tab.animate(keyframes, { ...options, pseudoElement: '::after' });
    // A browser that ignores `pseudoElement` would scale the whole tab instead of its underline.
    if (!(animation.effect instanceof KeyframeEffect) || animation.effect.pseudoElement !== '::after') {
        animation.cancel();
    }
}

/** Plays on a freshly mounted strip the move its CSS transition shows on a strip that stays mounted. */
function replayUnderlineMove(nav: HTMLElement, fromIndex: number, toIndex: number) {
    const from = resolveTabElement(nav.children[fromIndex]);
    const to = resolveTabElement(nav.children[toIndex]);
    if (!from || !to || typeof to.animate !== 'function') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const forward = toIndex > fromIndex;
    const exitOrigin = forward ? 'right' : 'left';
    const enterOrigin = forward ? 'left' : 'right';
    animateUnderline(
        from,
        [
            { transform: 'scaleX(1)', transformOrigin: exitOrigin },
            { transform: 'scaleX(0)', transformOrigin: exitOrigin },
        ],
        { duration: UNDERLINE_EXIT_MS, easing: 'ease-in' },
    );
    animateUnderline(
        to,
        [
            { transform: 'scaleX(0)', transformOrigin: enterOrigin },
            { transform: 'scaleX(1)', transformOrigin: enterOrigin },
        ],
        { duration: UNDERLINE_ENTER_MS, delay: UNDERLINE_EXIT_MS, easing: 'ease-out', fill: 'backwards' },
    );
}

/** Each visible arrow and the gradient behind it cover this much of the strip's end (`w-14`). */
const ARROW_COVER_PX = 56;
/** A tab's label starts this far inside its box (`px-3`). */
const TAB_LABEL_INSET_PX = 12;

/**
 * Marks the tabs whose label a visible arrow would cut, so the strip hides them whole: a scrolled
 * strip showed letter fragments beside its arrows ("Fi", "uth Social"), which read as a rendering
 * bug (#12793). A tab too wide to ever clear both arrows stays visible.
 */
function syncClippedTabs(nav: HTMLElement) {
    const bounds = nav.getBoundingClientRect();
    const maxScroll = Math.trunc(nav.scrollWidth - nav.clientWidth);
    const scrollLeft = Math.round(nav.scrollLeft);
    const clearLeft = maxScroll > 0 && scrollLeft > 0 ? bounds.left + ARROW_COVER_PX : -Infinity;
    const clearRight = maxScroll > 0 && scrollLeft < maxScroll ? bounds.right - ARROW_COVER_PX : Infinity;
    const clearWidth = bounds.width - 2 * ARROW_COVER_PX;

    for (const child of Array.from(nav.children)) {
        const tab = resolveTabElement(child) ?? child;
        const rect = tab.getBoundingClientRect();
        const labelLeft = rect.left + TAB_LABEL_INSET_PX;
        const labelRight = rect.right - TAB_LABEL_INSET_PX;
        const clipped = (labelLeft < clearLeft || labelRight > clearRight) && labelRight - labelLeft <= clearWidth;
        child.toggleAttribute('data-clipped', clipped);
    }
}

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
    trailing,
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
        if (element && lastStripActive?.key === resolveStripLabels(element)) {
            const index = resolveActiveIndex(element);
            const isRecent = performance.now() - lastStripActive.time < REPLAY_WINDOW_MS;
            if (isRecent && index !== -1 && lastStripActive.index !== -1 && index !== lastStripActive.index) {
                replayUnderlineMove(element, lastStripActive.index, index);
            }
        }
        return () => {
            if (element) {
                const key = resolveStripKey(element);
                lastStripScroll = { key, left: element.scrollLeft };
                lastStripActive = {
                    key: resolveStripLabels(element),
                    index: resolveActiveIndex(element),
                    time: performance.now(),
                };
            }
        };
    }, []);

    useEffect(() => {
        refresh();
    }, [children, refresh]);

    // The arrows' state covers resizes and late fonts; `children` covers a changed active tab.
    useLayoutEffect(() => {
        if (navRef.current) syncClippedTabs(navRef.current);
    }, [children, hiddenLeft, hiddenRight]);

    const throttledSyncClippedTabs = useThrottledCallback(syncClippedTabs);
    const handleScroll = useCallback(
        (event: UIEvent<HTMLElement>) => {
            onScroll(event);
            throttledSyncClippedTabs(event.currentTarget);
        },
        [onScroll, throttledSyncClippedTabs],
    );

    // A tab that mounts after the strip (Explore's Truth Social tab waits for the client and the user's
    // settings) shifts the active tab without re-activating it, which left the active tab under the
    // right arrow (#12793). Centre it again whenever the strip's tabs change.
    useEffect(() => {
        const nav = navRef.current;
        if (!nav) return;
        const observer = new MutationObserver(() => {
            const active = nav.querySelector<HTMLElement>(ACTIVE_TAB_SELECTOR);
            if (active) centerTabInStrip(active, nav);
        });
        observer.observe(nav, { childList: true });
        return () => observer.disconnect();
    }, []);

    // The underline leaves the old tab toward the new one and enters the new tab from the old one's
    // side. The tabs only know whether they are active, so the strip publishes which way the
    // selection moved. A mutation callback runs before the next style pass, in time for the transition.
    useEffect(() => {
        const nav = navRef.current;
        if (!nav) return;
        const findActive = () => nav.querySelector<HTMLElement>(ACTIVE_TAB_SELECTOR);
        let previous = findActive();
        const observer = new MutationObserver(() => {
            const current = findActive();
            if (!current || current === previous) return;
            if (previous?.isConnected) {
                const backward = current.getBoundingClientRect().left < previous.getBoundingClientRect().left;
                nav.dataset.direction = backward ? 'backward' : 'forward';
            }
            previous = current;
        });
        observer.observe(nav, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ['aria-current', 'data-state'],
        });
        return () => observer.disconnect();
    }, []);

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
                            'text-third hover:text-highlight absolute left-0 top-0 z-10 flex h-full transform-gpu cursor-pointer items-center pr-4 duration-100',
                            hiddenLeft ? 'pointer-events-none opacity-0' : '',
                        )}
                        aria-label={t`Scroll tabs left`}
                        onClick={() => scrollBy('left')}
                    >
                        {/* Opaque under the whole 36px button, then a 20px fade: no letter fragments beside the arrow. */}
                        <span className="to-primaryBottom absolute left-0 top-0 h-full w-14 bg-gradient-to-l from-transparent to-35%" />
                        <ChevronLeftIcon className="relative size-5 shrink-0" />
                    </button>
                    <button
                        type="button"
                        className={cn(
                            'text-third hover:text-highlight absolute right-0 top-0 z-10 flex h-full transform-gpu cursor-pointer items-center pl-4 duration-100',
                            hiddenRight ? 'pointer-events-none opacity-0' : '',
                        )}
                        aria-label={t`Scroll tabs right`}
                        onClick={() => scrollBy('right')}
                    >
                        <span className="to-primaryBottom absolute right-0 top-0 h-full w-14 bg-gradient-to-r from-transparent to-35%" />
                        <ChevronRightIcon className="relative size-5 shrink-0" />
                    </button>
                    <nav
                        ref={navRef}
                        className={cn(
                            // scroll-px-14 keeps scrollIntoView({ inline: 'nearest' }) clear of the arrows and their fade.
                            'group/underline no-scrollbar flex min-w-0 grow scroll-px-14 gap-3 overflow-x-auto',
                            // A tab an arrow would cut fades out whole; see syncClippedTabs.
                            '[&>*]:transition-opacity [&>[data-clipped]]:pointer-events-none [&>[data-clipped]]:opacity-0',
                            size === 'lg' ? 'text-xl' : 'text-base',
                        )}
                        aria-label={t`Tabs`}
                        onScroll={handleScroll}
                    >
                        {children}
                    </nav>
                </div>
                {trailing}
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
    branded: 'text-highlight',
    neutral: 'text-main',
};
const DATA_STATE_ACTIVE_CLASS_NAME = {
    branded: 'data-[state=active]:text-highlight',
    neutral: 'data-[state=active]:text-main',
};
const INACTIVE_CLASS_NAME = 'text-third';

/**
 * The underline is a pseudo-element over the tab's transparent bottom border, so it can be scaled.
 * On a switch it shrinks out of the old tab toward the new one, then grows into the new tab from the
 * old one's side: left to right by default, mirrored while the strip says `data-direction="backward"`.
 */
const UNDERLINE_CLASS_NAME = {
    // `festive-underline-tab` has no styles of its own: it is the Christmas skin's hook for the
    // underline (FestiveChrome.css), which a data attribute cannot reach since this returns classes.
    base: "festive-underline-tab relative border-b-4 border-transparent after:absolute after:inset-x-0 after:-bottom-1 after:h-1 after:transition-transform after:content-[''] motion-reduce:after:transition-none",
    branded: 'after:bg-highlight',
    neutral: 'after:bg-main',
    inactive:
        'after:origin-right after:scale-x-0 after:duration-150 after:ease-in group-data-[direction=backward]/underline:after:origin-left',
    active: 'after:origin-left after:scale-x-100 after:delay-150 after:duration-200 after:ease-out group-data-[direction=backward]/underline:after:origin-right',
    dataStateActive:
        'data-[state=active]:after:origin-left data-[state=active]:after:scale-x-100 data-[state=active]:after:delay-150 data-[state=active]:after:duration-200 data-[state=active]:after:ease-out group-data-[direction=backward]/underline:data-[state=active]:after:origin-right',
};

/** The one underline-tab look. For tab elements that cannot be an UnderlineTab, such as TabBarItem. */
export function getUnderlineTabClassName({ active, branded = true, size = 'lg' }: UnderlineTabClassNameOptions) {
    const tone = branded ? 'branded' : 'neutral';
    return cn(
        'active:bg-main/10 shrink-0 cursor-pointer whitespace-nowrap px-3 text-center font-bold',
        'focus-visible:ring-highlight outline-none focus-visible:ring-2',
        // Flex, not line-height: call-site text-* utilities reset leading and opened a gap above the underline.
        size === 'lg' ? 'inline-flex h-[43px] items-center md:h-[60px] md:py-[18px]' : 'inline-flex h-12 items-center',
        branded ? 'md:hover:text-highlight' : 'md:hover:text-main',
        UNDERLINE_CLASS_NAME.base,
        UNDERLINE_CLASS_NAME[tone],
        active === true ? UNDERLINE_CLASS_NAME.active : UNDERLINE_CLASS_NAME.inactive,
        active === true ? ACTIVE_CLASS_NAME[tone] : INACTIVE_CLASS_NAME,
        active === 'data-state' ? UNDERLINE_CLASS_NAME.dataStateActive : null,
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
