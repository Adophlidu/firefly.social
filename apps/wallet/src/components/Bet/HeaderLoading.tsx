import { classNames } from '@dimensiondev/utils/classNames';
import type { HTMLProps } from 'react';

function SkeletonLine({ className }: { className: string }) {
    return <div className={classNames('animate-pulse rounded bg-lightBg', className)} />;
}

/**
 * Mirrors the predictions page header (PortfolioCard) while it loads: label row
 * with the Available balance, the big value, the PnL row and the Transfer /
 * Explore pill pair in the card footer.
 */
export function HeaderLoading({ className }: HTMLProps<'div'>) {
    return (
        <div className={classNames('mx-4 mt-2 space-y-4 rounded-2xl bg-primaryBottom p-3', className)}>
            <div className="flex items-center justify-between gap-2">
                <SkeletonLine className="h-5 w-20" />
                <SkeletonLine className="h-5 w-28" />
            </div>
            <SkeletonLine className="h-10 w-36 rounded-lg" />
            <SkeletonLine className="h-5 w-40" />
            <div className="flex gap-3">
                <SkeletonLine className="h-10 flex-1 rounded-full" />
                <SkeletonLine className="h-10 flex-1 rounded-full" />
            </div>
        </div>
    );
}
