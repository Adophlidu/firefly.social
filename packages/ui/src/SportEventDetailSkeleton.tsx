'use client';

import { memo } from 'react';

export const SportEventDetailSkeleton = memo(function SportEventDetailSkeleton() {
    return (
        <div className="animate-pulse pb-20 motion-reduce:animate-none">
            {/* Sticky header bar */}
            <div className="border-line bg-primaryBottom sticky top-0 z-40 flex h-11 items-center justify-between border-b px-4 md:h-[60px]">
                <div className="flex min-w-0 items-center gap-2">
                    <div className="bg-skeleton size-6 rounded" />
                    <div className="bg-skeleton h-5 w-48 rounded md:h-6 md:w-64" />
                </div>
            </div>

            {/* Event overview / team data section skeleton */}
            <div className="flex items-start gap-4 p-4">
                <div className="bg-skeleton size-[52px] shrink-0 rounded" />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="bg-skeleton h-5 w-3/4 rounded" />
                    <div className="mt-1 flex items-center gap-1.5">
                        <div className="bg-skeleton size-5 rounded-full" />
                        <div className="bg-skeleton h-5 w-14 rounded-full" />
                        <div className="bg-skeleton h-4 w-32 rounded" />
                    </div>
                </div>
            </div>

            {/* Chart skeleton */}
            <div className="bg-skeleton mx-4 h-[232px] rounded-lg" />

            {/* Markets skeleton */}
            <div className="mx-4 mt-4 flex flex-col gap-3">
                <div className="bg-skeleton h-10 rounded-lg" />
                <div className="bg-skeleton h-24 rounded-lg" />
            </div>

            {/* Tabs skeleton */}
            <div className="mx-4 mt-6 flex gap-4">
                <div className="bg-skeleton h-8 w-20 rounded" />
                <div className="bg-skeleton h-8 w-20 rounded" />
            </div>

            {/* Tab content skeleton */}
            <div className="mx-4 mt-4 flex flex-col gap-3">
                <div className="bg-skeleton h-4 w-3/4 rounded" />
                <div className="bg-skeleton h-4 w-1/2 rounded" />
                <div className="bg-skeleton h-4 w-2/3 rounded" />
            </div>
        </div>
    );
});
