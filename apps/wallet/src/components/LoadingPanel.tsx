import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import type { PropsWithChildren } from 'react';

export function LoadingPanel({ children, className }: PropsWithChildren<{ className?: string }>) {
    return (
        <div className={classNames('flex h-48 w-full flex-col items-center justify-center', className)}>
            <LoadingIcon />
            <h4 className="mt-2 text-sm font-medium">{children}</h4>
        </div>
    );
}
