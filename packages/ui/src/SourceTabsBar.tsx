'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import type { HTMLProps, PropsWithChildren } from 'react';

export interface SourceTabsBarProps extends PropsWithChildren<HTMLProps<HTMLDivElement>> {
    isStickyOffset?: boolean;
}

export function SourceTabsBar({ className, children, isStickyOffset }: SourceTabsBarProps) {
    return (
        <div
            className={classNames(
                'no-scrollbar border-line bg-primaryBottom sticky top-[54px] z-30 flex w-full items-center overflow-x-auto overflow-y-hidden border-b px-3 md:top-0',
                { 'top-[53px]': !!isStickyOffset },
                className,
            )}
        >
            <nav className="no-scrollbar flex min-w-0 grow gap-3 overflow-x-auto text-xl" aria-label="Tabs">
                {children}
            </nav>
        </div>
    );
}
