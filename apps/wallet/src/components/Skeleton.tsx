import { classNames } from '@dimensiondev/utils/classNames';
import type { PropsWithChildren } from 'react';

export function Skeleton({
    className,
    isLoading = true,
    children,
}: PropsWithChildren<{ className?: string; isLoading?: boolean }>) {
    if (isLoading) return <div className={classNames('animate-pulse rounded bg-lightBg', className)} />;
    return children;
}
