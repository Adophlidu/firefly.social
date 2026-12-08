'use client';

import { useThrottledCallback } from '@dimensiondev/hooks/useThrottledCallback';
import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { cn } from '@dimensiondev/utils/cn';
import { handleTabReselect } from '@dimensiondev/utils/scrollTabListToTop';
import { useLingui } from '@lingui/react/macro';
import {
    type ComponentPropsWithoutRef,
    createContext,
    type ElementType,
    type HTMLProps,
    type MouseEvent,
    type PropsWithChildren,
    type ReactNode,
    type Ref,
    useCallback,
    useContext,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

type HorizontalScrollDirection = 'left' | 'right';

interface HorizontalScrollMetrics {
    scrollLeft: number;
    clientWidth: number;
    scrollWidth: number;
}

const HORIZONTAL_SCROLL_PAGE_RATIO = 0.75;

function getNextHorizontalScrollLeft(metrics: HorizontalScrollMetrics, direction: HorizontalScrollDirection): number {
    const { scrollLeft, clientWidth, scrollWidth } = metrics;
    const maxScroll = Math.max(0, scrollWidth - clientWidth);
    const step = clientWidth * HORIZONTAL_SCROLL_PAGE_RATIO;

    if (direction === 'left') {
        return Math.max(0, scrollLeft - step);
    }

    return Math.min(maxScroll, scrollLeft + step);
}

/**
 * Underline tabs live in UnderlineTabs; Tabs keeps the segmented (`solid`), pill (`subtle`) and
 * filled pill (`filled`: the selected pill is solid, no track) looks.
 */
type Variant = 'solid' | 'subtle' | 'filled';

export interface TabsProps<T = string>
    extends PropsWithChildren, Omit<HTMLProps<HTMLDivElement>, 'onChange' | 'value'> {
    value: T;
    onChange: (value: T) => void;
    variant?: Variant;
}

interface TabContextProps {
    value: string;
    onChange: (value: string) => void;
    variant: Variant;
}

const TabContext = createContext<TabContextProps>({
    value: '',
    onChange: () => {
        throw new Error('The `TabContext` is error');
    },
    variant: 'solid',
});

export function Tabs<T = string>(props: TabsProps<T>) {
    const { t } = useLingui();
    const { value, onChange, children, variant = 'solid' } = props;
    const [hiddenLeft, setHiddenLeft] = useState(true);
    const [hiddenRight, setHiddenRight] = useState(true);
    const listRef = useRef<HTMLUListElement>(null);

    const updateArrows = useCallback((target: HTMLElement) => {
        if (target.scrollWidth <= target.clientWidth) {
            setHiddenLeft(true);
            setHiddenRight(true);
            return;
        }
        setHiddenLeft(target.scrollLeft <= 0);
        setHiddenRight(Math.round(target.scrollLeft) >= Math.trunc(target.scrollWidth - target.clientWidth));
    }, []);

    const throttledUpdateArrows = useThrottledCallback(updateArrows);

    useEffect(() => {
        const element = listRef.current;
        if (!element) return;
        const resizeObserver = new ResizeObserver(() => updateArrows(element));
        resizeObserver.observe(element);
        updateArrows(element);
        return () => resizeObserver.disconnect();
    }, [updateArrows]);

    useEffect(() => {
        const element = listRef.current;
        if (!element) return;
        updateArrows(element);
    }, [children, updateArrows]);

    const onScrollTo = useCallback((direction: 'left' | 'right') => {
        const element = listRef.current;
        if (!element) return;
        const nextLeft = getNextHorizontalScrollLeft(
            {
                scrollLeft: element.scrollLeft,
                clientWidth: element.clientWidth,
                scrollWidth: element.scrollWidth,
            },
            direction,
        );
        element.scrollTo({ behavior: 'smooth', left: nextLeft });
    }, []);

    // Scroll the active tab to center when value changes
    useLayoutEffect(() => {
        const container = listRef.current;
        if (!container) return;

        let cancelled = false;
        let attempts = 0;

        const centerActiveTab = () => {
            if (cancelled || attempts >= 4) return;
            attempts += 1;

            const activeTab = container.querySelector<HTMLElement>('[aria-current="page"]');
            if (!activeTab) {
                requestAnimationFrame(centerActiveTab);
                return;
            }

            const targetLeft = activeTab.offsetLeft - (container.clientWidth - activeTab.clientWidth) / 2;
            const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
            const clampedLeft = Math.max(0, Math.min(targetLeft, maxScroll));

            if (Math.abs(container.scrollLeft - clampedLeft) > 1) {
                container.scrollTo({ left: clampedLeft, behavior: 'smooth' });
            }
        };

        centerActiveTab();

        return () => {
            cancelled = true;
        };
    }, [value]);

    const contextValue = useMemo(() => {
        return {
            onChange,
            value: value as string,
            variant,
        } as TabContextProps;
    }, [onChange, value, variant]);
    const variantClassName = (
        {
            solid: 'gap-1 bg-bg p-1 rounded-full min-w-0',
            subtle: 'space-x-2 py-1.6',
            filled: 'gap-1.5',
        } satisfies Record<Variant, string>
    )[variant];

    return (
        <TabContext.Provider value={contextValue}>
            {/* min-w-0: as a flex item the wrapper must be able to shrink, or the nav never scrolls. */}
            <div className="relative min-w-0">
                <button
                    type="button"
                    className={cn(
                        'hover:text-highlight absolute left-0 z-10 flex h-full transform-gpu cursor-pointer items-center pl-4 duration-100',
                        hiddenLeft ? 'pointer-events-none opacity-0' : '',
                    )}
                    aria-label={t`Scroll tabs left`}
                    onClick={() => onScrollTo('left')}
                >
                    {/* Opaque under the whole 36px button, then a 20px fade: no letter fragments beside the arrow. */}
                    <span className="to-primaryBottom absolute left-0 top-0 h-full w-14 bg-gradient-to-l from-transparent to-35%" />
                    <span className="shadow-action border-line bg-primaryBottom relative flex size-5 shrink-0 items-center justify-center rounded-full border">
                        <ChevronLeftIcon className="relative h-2 w-auto shrink-0" />
                    </span>
                </button>
                <button
                    type="button"
                    className={cn(
                        'hover:text-highlight absolute right-0 z-10 flex h-full transform-gpu cursor-pointer items-center pr-4 duration-100',
                        hiddenRight ? 'pointer-events-none opacity-0' : '',
                    )}
                    aria-label={t`Scroll tabs right`}
                    onClick={() => onScrollTo('right')}
                >
                    <span className="to-primaryBottom absolute right-0 top-0 h-full w-14 bg-gradient-to-r from-transparent to-35%" />
                    <span className="shadow-action border-line bg-primaryBottom relative flex size-5 shrink-0 items-center justify-center rounded-full border">
                        <ChevronRightIcon className="relative h-2 w-auto shrink-0" />
                    </span>
                </button>
                <nav aria-label={t`Tabs`}>
                    <ul
                        className={cn(
                            // scroll-px-14 keeps scrollIntoView({ inline: 'nearest' }) clear of the arrows and their fade.
                            'no-scrollbar m-0 flex scroll-px-14 list-none overflow-x-auto p-0',
                            variantClassName,
                            props.className,
                        )}
                        ref={listRef}
                        onScroll={(event) => throttledUpdateArrows(event.currentTarget)}
                    >
                        {children}
                    </ul>
                </nav>
            </div>
        </TabContext.Provider>
    );
}

export type TabProps<E extends ElementType = 'a'> = {
    value: string;
    disabled?: boolean;
    /** Element to render as, such as an app's Link component. Not `as`, which Next's Link already uses. */
    component?: E;
    className?: string;
    children?: ReactNode;
    ref?: Ref<HTMLElement>;
    /** Runs when the active tab is clicked again; defaults to scrolling its list to the top. */
    onReselect?: () => void;
} & Omit<ComponentPropsWithoutRef<E>, 'component' | 'className' | 'children' | 'ref' | 'value' | 'disabled'>;

export function Tab<E extends ElementType = 'a'>({
    children,
    value,
    className,
    disabled,
    onReselect,
    component,
    ref,
    ...rest
}: TabProps<E>) {
    const { value: currentTab, onChange, variant } = useContext(TabContext);
    const Component = (component ?? 'a') as ElementType;
    const liVariantClassName = (
        {
            solid: 'text-sm leading-5 font-medium',
            subtle: 'text-sm font-semibold cursor-pointer',
            filled: 'text-sm leading-5 cursor-pointer',
        } satisfies Record<Variant, string>
    )[variant];
    const variantClassName = (
        {
            solid: cn(
                'flex h-8 items-center rounded-full px-4 transition-colors',
                currentTab === value ? 'bg-main text-primaryBottom' : 'text-main hover:bg-lightBg cursor-pointer',
            ),
            subtle: cn(
                // Flex-centered: with the 1px border, leading-8 in an h-8 box drops the text 1px.
                'text-main flex h-8 items-center rounded-full border px-4 duration-100',
                currentTab === value ? 'border-secondaryLine bg-bg' : 'text-third border-transparent',
            ),
            filled: cn(
                'inline-flex h-9 items-center gap-1.5 rounded-full px-3 transition-colors',
                currentTab === value
                    ? 'bg-main text-primaryBottom font-semibold'
                    : 'text-main/75 hover:bg-lightBg font-medium',
            ),
        } satisfies Record<Variant, string>
    )[variant];

    return (
        <li
            className={cn(
                'flex list-none justify-center lg:flex-initial lg:justify-start',
                {
                    'opacity-40': !!disabled,
                },
                liVariantClassName,
            )}
        >
            <Component
                {...rest}
                ref={ref}
                className={cn(variantClassName, 'whitespace-nowrap', className)}
                aria-current={currentTab === value ? 'page' : undefined}
                onClick={(event: MouseEvent<HTMLElement>) => {
                    (rest as { onClick?: (event: MouseEvent<HTMLElement>) => void }).onClick?.(event);
                    if (disabled) return;
                    if (currentTab === value) handleTabReselect(event, onReselect);
                    else onChange?.(value);
                }}
            >
                {children}
            </Component>
        </li>
    );
}
