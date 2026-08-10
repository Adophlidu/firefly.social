'use client';

import ArrowLeftIcon from '@dimensiondev/assets/arrow-left.svg';
import ArrowRightIcon from '@dimensiondev/assets/arrow-right.svg';
import { classNames } from '@dimensiondev/utils';
import {
    createContext,
    type HTMLProps,
    type PropsWithChildren,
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

type ThrottledCallback<T extends (...args: any[]) => void> = T & {
    cancel: () => void;
};

/**
 * Creates a throttled callback using requestAnimationFrame.
 * The callback will be executed at most once per animation frame (~60fps),
 * making it ideal for scroll and resize event handlers.
 */
function useThrottledCallback<T extends (...args: any[]) => void>(callback: T): ThrottledCallback<T> {
    const rafIdRef = useRef<number | null>(null);
    const callbackRef = useRef(callback);

    callbackRef.current = callback;

    const cancel = useCallback(() => {
        if (rafIdRef.current !== null) {
            cancelAnimationFrame(rafIdRef.current);
            rafIdRef.current = null;
        }
    }, []);

    const throttledCallback = useMemo(() => {
        const fn = ((...args: Parameters<T>) => {
            if (rafIdRef.current !== null) return;

            rafIdRef.current = requestAnimationFrame(() => {
                callbackRef.current(...args);
                rafIdRef.current = null;
            });
        }) as unknown as ThrottledCallback<T>;

        fn.cancel = cancel;
        return fn;
    }, [cancel]);

    return throttledCallback;
}

type Variant = 'default' | 'second' | 'solid' | 'subtle' | 'main';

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
    variant: 'default',
});

export function Tabs<T = string>(props: TabsProps<T>) {
    const { value, onChange, children, variant = 'default' } = props;
    const [hiddenLeft, setHiddenLeft] = useState(true);
    const [hiddenRight, setHiddenRight] = useState(true);
    const navRef = useRef<HTMLElement>(null);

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
        const element = navRef.current;
        if (!element) return;
        const resizeObserver = new ResizeObserver(() => updateArrows(element));
        resizeObserver.observe(element);
        updateArrows(element);
        return () => resizeObserver.disconnect();
    }, [updateArrows]);

    useEffect(() => {
        const element = navRef.current;
        if (!element) return;
        updateArrows(element);
    }, [children, updateArrows]);

    const onScrollTo = useCallback((direction: 'left' | 'right') => {
        const element = navRef.current;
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
        const container = navRef.current;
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
            default: 'space-x-4',
            second: 'space-x-0',
            solid: 'space-x-0 border border-secondaryLine py-1 px-[5px] rounded-[6px] min-w-0',
            subtle: 'space-x-2 py-1.6',
            main: 'border-b border-b-line space-x-6',
        } satisfies Record<Variant, string>
    )[variant];

    return (
        <TabContext.Provider value={contextValue}>
            <div className="relative">
                <button
                    type="button"
                    className={classNames(
                        'hover:text-highlight absolute left-0 z-10 flex h-full transform-gpu cursor-pointer items-center pl-4 duration-100',
                        hiddenLeft ? 'pointer-events-none opacity-0' : '',
                    )}
                    aria-label="Scroll tabs left"
                    onClick={() => onScrollTo('left')}
                >
                    <span className="to-primaryBottom absolute top-0 left-0 h-full w-14 bg-gradient-to-l from-transparent to-55%" />
                    <span className="shadow-action border-line bg-primaryBottom relative flex size-5 shrink-0 items-center justify-center rounded-full border">
                        <ArrowLeftIcon className="relative h-2 w-auto shrink-0" />
                    </span>
                </button>
                <button
                    type="button"
                    className={classNames(
                        'hover:text-highlight absolute right-0 z-10 flex h-full transform-gpu cursor-pointer items-center pr-4 duration-100',
                        hiddenRight ? 'pointer-events-none opacity-0' : '',
                    )}
                    aria-label="Scroll tabs right"
                    onClick={() => onScrollTo('right')}
                >
                    <span className="to-primaryBottom absolute top-0 right-0 h-full w-14 bg-gradient-to-r from-transparent to-55%" />
                    <span className="shadow-action border-line bg-primaryBottom relative flex size-5 shrink-0 items-center justify-center rounded-full border">
                        <ArrowRightIcon className="relative h-2 w-auto shrink-0" />
                    </span>
                </button>
                <nav
                    className={classNames('no-scrollbar flex overflow-x-auto', variantClassName, props.className)}
                    aria-label="Tabs"
                    ref={navRef}
                    onScroll={(event) => throttledUpdateArrows(event.currentTarget)}
                >
                    {children}
                </nav>
            </div>
        </TabContext.Provider>
    );
}

interface TabProps extends HTMLProps<HTMLLIElement> {
    value: string;
    disabled?: boolean;
}

export function Tab({ children, value, className, disabled, ...props }: TabProps) {
    const { value: currentTab, onChange, variant } = useContext(TabContext);
    const liVariantClassName = (
        {
            default: 'flex-1 text-sm sm:text-xl',
            second: 'flex-1 text-sm sm:text-base',
            solid: 'text-sm leading-5 font-medium',
            subtle: 'text-sm font-semibold cursor-pointer',
            main: '',
        } satisfies Record<Variant, string>
    )[variant];
    const variantClassName = (
        {
            default: classNames(
                'hover:text-main h-[43px] border-b-2 px-4 text-center leading-[43px] font-bold hover:cursor-pointer md:h-[60px] md:py-[18px] md:leading-6',
                currentTab === value ? 'border-farcasterPrimary text-main' : 'text-third border-transparent',
            ),
            second: classNames(
                'hover:text-main border-b-2 text-center font-bold hover:cursor-pointer sm:p-4 sm:pb-3 sm:leading-5',
                currentTab === value ? 'border-farcasterPrimary text-main' : 'text-third border-transparent',
            ),
            solid: classNames(
                'hover:text-highlight h-8 rounded-[4px] px-[12px] py-[6px] transition-colors',
                currentTab === value ? 'bg-bg text-highlight' : 'text-second cursor-pointer',
            ),
            subtle: classNames(
                'text-main h-8 rounded-full border px-4 leading-8 duration-100',
                currentTab === value ? 'border-secondaryLine bg-bg' : 'text-third border-transparent',
            ),
            main: classNames(
                'hover:text-highlight h-12 cursor-pointer border-b-4 text-base !leading-[48px] font-bold duration-100',
                currentTab === value ? 'border-highlight text-highlight' : 'text-third border-transparent',
            ),
        } satisfies Record<Variant, string>
    )[variant];

    return (
        <li
            className={classNames(
                'flex list-none justify-center lg:flex-initial lg:justify-start',
                {
                    'opacity-40': !!disabled,
                },
                liVariantClassName,
                className,
            )}
            {...props}
        >
            <a
                className={classNames(variantClassName, 'whitespace-nowrap')}
                aria-current={currentTab === value ? 'page' : undefined}
                onClick={() => {
                    if (disabled) return;
                    onChange?.(value);
                }}
            >
                {children}
            </a>
        </li>
    );
}
