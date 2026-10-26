import { Skeleton } from '@dimensiondev/ui/Skeleton';

export function OpenOrdersSkeleton() {
    return (
        <div className="w-full pt-4">
            {Array.from({ length: 1 }).map((_, index) => (
                <div key={index} className="w-full space-y-3 p-4">
                    <div className="flex w-full items-center gap-2">
                        <Skeleton className="size-6 rounded-md" />
                        <Skeleton className="h-4 w-3/4" />
                    </div>

                    <div className="w-full space-y-2">
                        <div className="grid w-full grid-cols-2 gap-2">
                            <div className="space-y-2">
                                <Skeleton className="h-5 w-24" />
                                <Skeleton className="h-4 w-16" />
                            </div>
                            <div className="space-y-2">
                                <Skeleton className="h-5 w-20" />
                                <Skeleton className="h-4 w-14" />
                            </div>
                        </div>
                        <div className="grid w-full grid-cols-2 gap-2">
                            <div className="space-y-2">
                                <Skeleton className="h-5 w-16" />
                                <Skeleton className="h-4 w-14" />
                            </div>
                            <div className="space-y-2">
                                <Skeleton className="h-5 w-28" />
                                <Skeleton className="h-4 w-16" />
                            </div>
                        </div>
                    </div>

                    <Skeleton className="h-10 w-full rounded-[10px]" />
                </div>
            ))}
        </div>
    );
}
