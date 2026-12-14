import { memo } from 'react';

/** The card detail layout while the card loads (also the route's `loading.tsx`). */
export const CardDetailSkeleton = memo(function CardDetailSkeleton() {
    return (
        <div className="min-h-dvh" aria-busy>
            <div className="flex h-[60px] items-center gap-2 px-4 md:h-[72px] md:px-6">
                <div className="size-6 animate-pulse rounded-full bg-skeleton" />
                <div className="h-6 w-40 animate-pulse rounded bg-skeleton" />
            </div>
            <div className="flex flex-col gap-6 px-4 pb-6 md:flex-row md:gap-4 md:px-6">
                <div className="flex w-full flex-col items-center md:w-[400px] md:shrink-0">
                    <div className="aspect-[400/340] w-full animate-pulse rounded-2xl bg-skeleton" />
                    <div className="flex gap-2 py-4">
                        <div className="size-[72px] animate-pulse rounded-xl bg-skeleton" />
                        <div className="size-[72px] animate-pulse rounded-xl bg-skeleton" />
                    </div>
                </div>
                <div className="flex flex-1 flex-col gap-6 md:px-8">
                    <div className="flex flex-col gap-3">
                        <div className="h-5 w-3/4 animate-pulse rounded bg-skeleton" />
                        <div className="h-7 w-1/2 animate-pulse rounded bg-skeleton" />
                        <div className="h-6 w-24 animate-pulse rounded-full bg-skeleton" />
                    </div>
                    <div className="h-10 w-full animate-pulse rounded bg-skeleton" />
                    <div className="flex flex-col gap-2">
                        {Array.from({ length: 8 }, (_, index) => (
                            <div key={index} className="h-5 w-full animate-pulse rounded bg-skeleton" />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
});
