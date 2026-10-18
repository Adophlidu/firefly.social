'use client';

import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { cn } from '@dimensiondev/utils/cn';
import type { HTMLProps, ReactNode } from 'react';

import { useComeBack } from '#/hooks/useComeback.js';

export function Title({ title, className, children }: Omit<HTMLProps<'div'>, 'title'> & { title?: ReactNode | null }) {
    const comeback = useComeBack();
    return (
        <div className={cn('z-40 flex h-[60px] w-full items-center bg-primaryBottom pl-4 pr-3', className)}>
            <div className="mr-auto flex items-center gap-7 overflow-auto">
                <ArrowLeftIcon
                    width={24}
                    height={24}
                    className="shrink-0 cursor-pointer text-lightMain"
                    onClick={comeback}
                />
                <span className="truncate text-xl font-black text-lightMain">{title ?? '-'}</span>
            </div>
            {children}
        </div>
    );
}
