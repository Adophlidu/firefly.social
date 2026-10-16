'use client';

import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { t } from '@lingui/core/macro';
import { type HTMLProps, type PropsWithChildren, useEffect, useLayoutEffect, useRef } from 'react';

import { useScrollArrows } from '#/useScrollArrows.js';

export interface SourceTabsBarProps extends PropsWithChildren<HTMLProps<HTMLDivElement>> {
    isStickyOffset?: boolean;
}

// template.tsx remounts route subtrees on every navigation, discarding the strip's
// scroll position with the old DOM node. Carry it across the remount (keyed by the
// strip's first tab so different pages' strips don't bleed into each other), so the
// active-tab reveal starts from where the user left off instead of jumping to 0.
let lastStripScroll: { key: string; left: number } | null = null;

function resolveStripKey(element: HTMLElement | null) {
    return element?.querySelector('a')?.getAttribute('href') ?? '';
}

export function SourceTabsBar({ className, children, isStickyOffset }: SourceTabsBarProps) {
    const navRef = useRef<HTMLElement>(null);
    const { hiddenLeft, hiddenRight, scrollBy, onScroll, refresh } = useScrollArrows(navRef);

    // Restore before paint; the passive active-tab reveal in SourceTab then animates
    // from the restored position straight to the new active tab.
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
        <div
            className={classNames(
                'no-scrollbar border-line bg-primaryBottom sticky top-[54px] z-30 flex w-full items-center overflow-x-auto overflow-y-hidden border-b px-3 md:top-0',
                { 'top-[53px]': !!isStickyOffset },
                className,
            )}
        >
            <div className="relative flex min-w-0 grow">
                <button
                    type="button"
                    className={classNames(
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
                    className={classNames(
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
                    className="no-scrollbar flex min-w-0 grow gap-3 overflow-x-auto text-xl"
                    aria-label="Tabs"
                    onScroll={onScroll}
                >
                    {children}
                </nav>
            </div>
        </div>
    );
}
