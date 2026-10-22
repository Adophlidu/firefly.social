'use client';

import { memo } from 'react';

export const SportRecommendationsSkeleton = memo(function SportRecommendationsSkeleton() {
    return (
        <section className="mt-4 flex animate-pulse flex-col gap-4 motion-reduce:animate-none">
            <div className="flex items-center justify-between px-3">
                <div className="bg-skeleton h-6 w-28 rounded" />
                <div className="bg-skeleton h-5 w-12 rounded" />
            </div>
            <div className="flex flex-col gap-4">
                {Array.from({ length: 3 }, (_, i) => (
                    <div
                        key={i}
                        className="border-line bg-primaryBottom flex min-h-[104px] items-center gap-3 rounded-lg border p-4"
                    >
                        <div className="flex w-12 shrink-0 flex-col items-center gap-2">
                            <div className="bg-skeleton size-12 rounded-lg" />
                            <div className="bg-skeleton h-4 w-10 rounded" />
                        </div>
                        <div className="flex flex-1 flex-col items-center gap-2">
                            <div className="bg-skeleton h-5 w-16 rounded" />
                            <div className="bg-skeleton h-4 w-12 rounded" />
                        </div>
                        <div className="flex w-12 shrink-0 flex-col items-center gap-2">
                            <div className="bg-skeleton size-12 rounded-lg" />
                            <div className="bg-skeleton h-4 w-10 rounded" />
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
});
