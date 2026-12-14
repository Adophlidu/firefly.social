import { memo } from 'react';

/** Loading layout of the pack detail page body (below the header); same grid as `CardPackDetailPage`. */
export const CardPackDetailSkeleton = memo(function CardPackDetailSkeleton() {
    return (
        <div
            className="flex flex-col gap-6 px-4 pb-6 md:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_372px] lg:items-start lg:gap-x-8 lg:gap-y-4 lg:pt-4"
            aria-busy
        >
            <div className="flex flex-col gap-4 lg:col-start-2 lg:row-start-3">
                <div className="aspect-square w-full animate-pulse rounded-2xl bg-skeleton" />
                <div className="h-7 w-2/3 animate-pulse rounded bg-skeleton" />
                <div className="grid grid-cols-2 gap-2">
                    <div className="h-14 animate-pulse rounded-lg bg-skeleton" />
                    <div className="h-14 animate-pulse rounded-lg bg-skeleton" />
                </div>
                <div className="h-[54px] animate-pulse rounded-full bg-skeleton" />
            </div>
            <div className="h-11 animate-pulse rounded-lg bg-skeleton lg:col-span-2 lg:row-start-1" />
            <div className="h-6 w-3/4 animate-pulse rounded bg-skeleton lg:col-span-2 lg:row-start-2 lg:w-1/2" />
            <div className="flex min-w-0 flex-col gap-6 lg:col-start-1 lg:row-start-3">
                <div className="flex gap-2">
                    {Array.from({ length: 4 }, (_, index) => (
                        <div key={index} className="h-12 flex-1 animate-pulse rounded-[10px] bg-skeleton" />
                    ))}
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                    {Array.from({ length: 8 }, (_, index) => (
                        <div key={index} className="aspect-[3/4] animate-pulse rounded-xl bg-skeleton" />
                    ))}
                </div>
            </div>
        </div>
    );
});
