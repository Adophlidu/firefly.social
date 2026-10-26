import { Skeleton } from '@dimensiondev/ui/Skeleton';

export function BetEventLoading() {
    return (
        <div className="flex w-full flex-1 flex-col">
            {/* Header: image + title + close */}
            <div className="grid w-full grid-cols-[40px_1fr_36px] items-center gap-2 p-4">
                <Skeleton className="size-10 rounded-lg" />
                <div className="flex flex-col gap-1.5">
                    <Skeleton className="h-4 w-4/5 rounded" />
                    <Skeleton className="h-4 w-3/5 rounded" />
                </div>
                <Skeleton className="size-6 rounded" />
            </div>
            {/* Buy/Sell tabs + Market/Limit toggle */}
            <div className="flex h-8 items-center justify-between px-4">
                <Skeleton className="h-7 w-28 rounded-full" />
                <Skeleton className="h-5 w-16 rounded" />
            </div>
            {/* Outcome buttons */}
            <div className="grid w-full grid-cols-2 gap-3 px-4 pt-4">
                <Skeleton className="h-10 rounded-lg" />
                <Skeleton className="h-10 rounded-lg" />
            </div>
            {/* Form area */}
            <div className="flex flex-col gap-3 px-4 pt-6">
                <Skeleton className="h-5 w-20 rounded" />
                <Skeleton className="h-12 w-full rounded-xl" />
                <Skeleton className="h-5 w-24 rounded" />
                <Skeleton className="h-12 w-full rounded-full" />
            </div>
        </div>
    );
}
