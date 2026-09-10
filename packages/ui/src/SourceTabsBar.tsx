'use client';

import ArrowLeftIcon from '@dimensiondev/assets/arrow-left.svg';
import ArrowRightIcon from '@dimensiondev/assets/arrow-right.svg';
import { classNames } from '@dimensiondev/utils/classNames';
import { t } from '@lingui/core/macro';
import { type HTMLProps, type PropsWithChildren, useEffect, useRef } from 'react';

import { useScrollArrows } from '#/useScrollArrows.js';

export interface SourceTabsBarProps extends PropsWithChildren<HTMLProps<HTMLDivElement>> {
    isStickyOffset?: boolean;
}

export function SourceTabsBar({ className, children, isStickyOffset }: SourceTabsBarProps) {
    const navRef = useRef<HTMLElement>(null);
    const { hiddenLeft, hiddenRight, scrollBy, onScroll, refresh } = useScrollArrows(navRef);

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
                        'absolute left-0 top-0 z-10 flex h-full transform-gpu cursor-pointer items-center pr-4 duration-100 hover:text-highlight',
                        hiddenLeft ? 'pointer-events-none opacity-0' : '',
                    )}
                    aria-label={t`Scroll tabs left`}
                    onClick={() => scrollBy('left')}
                >
                    <span className="to-primaryBottom absolute left-0 top-0 h-full w-14 bg-gradient-to-l from-transparent to-55%" />
                    <span className="shadow-action border-line bg-primaryBottom relative flex size-5 shrink-0 items-center justify-center rounded-full border">
                        <ArrowLeftIcon className="relative h-2 w-auto shrink-0" />
                    </span>
                </button>
                <button
                    type="button"
                    className={classNames(
                        'absolute right-0 top-0 z-10 flex h-full transform-gpu cursor-pointer items-center pl-4 duration-100 hover:text-highlight',
                        hiddenRight ? 'pointer-events-none opacity-0' : '',
                    )}
                    aria-label={t`Scroll tabs right`}
                    onClick={() => scrollBy('right')}
                >
                    <span className="to-primaryBottom absolute right-0 top-0 h-full w-14 bg-gradient-to-r from-transparent to-55%" />
                    <span className="shadow-action border-line bg-primaryBottom relative flex size-5 shrink-0 items-center justify-center rounded-full border">
                        <ArrowRightIcon className="relative h-2 w-auto shrink-0" />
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
