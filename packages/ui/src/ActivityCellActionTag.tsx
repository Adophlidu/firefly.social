'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { cloneElement, type HTMLProps, type PropsWithChildren, type ReactElement } from 'react';

interface Props extends HTMLProps<'div'> {
    icon: ReactElement<any>;
}

export function ActivityCellActionTag({ icon, className, children }: PropsWithChildren<Props>) {
    return (
        <div
            className={classNames(
                'border-main flex h-[22px] items-center rounded-lg border px-2 text-sm leading-[22px] font-normal whitespace-nowrap',
                className,
            )}
        >
            {cloneElement(icon, { width: 12, height: 12, className: 'shrink-0 mr-1' })}
            {children}
        </div>
    );
}
