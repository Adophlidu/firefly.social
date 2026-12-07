import { Skeleton } from '@dimensiondev/ui/Skeleton';

const ROW_KEYS = ['r0', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'r9'] as const;

/** Rows in the shape of PredictionLeaderboardItem. */
export function PredictionLeaderboardSkeleton() {
    return (
        <div aria-busy>
            {ROW_KEYS.map((key) => (
                <div key={key} className="flex items-center gap-2 p-3">
                    <div className="flex w-[30px] shrink-0 justify-center">
                        <Skeleton className="h-4 w-3" />
                    </div>
                    <Skeleton className="size-9 shrink-0 rounded-full" />
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <Skeleton className="h-3.5 w-24" />
                        <Skeleton className="h-3 w-20" />
                    </div>
                    <div className="flex flex-col items-end gap-1.5 md:hidden">
                        <Skeleton className="h-3.5 w-16" />
                        <Skeleton className="h-3 w-12" />
                    </div>
                    <div className="hidden items-center gap-2 md:flex">
                        <div className="flex w-[120px] justify-end">
                            <Skeleton className="h-3.5 w-16" />
                        </div>
                        <div className="flex w-[100px] justify-end">
                            <Skeleton className="h-3.5 w-14" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}
