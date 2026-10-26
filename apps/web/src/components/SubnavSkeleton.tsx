import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';

const PRIMARY_TAB_SKELETONS = [
    { key: 'first', className: 'w-20' },
    { key: 'second', className: 'w-12' },
    { key: 'third', className: 'w-24' },
    { key: 'fourth', className: 'w-14' },
    { key: 'fifth', className: 'w-12' },
] as const;

const SECONDARY_TAB_KEYS = ['first', 'second'] as const;

export function SubnavSkeleton() {
    return (
        <div className="overflow-hidden px-4" data-subnav-loading aria-hidden>
            <div className="flex h-[45px] items-center gap-5">
                {PRIMARY_TAB_SKELETONS.map(({ key, className }) => (
                    <Skeleton className={cn('h-4 shrink-0 rounded', className)} key={key} />
                ))}
            </div>
            <div className="mb-2 mt-3 flex h-[30px] items-center justify-between gap-2">
                <div className="flex gap-2">
                    {SECONDARY_TAB_KEYS.map((key) => (
                        <Skeleton className="h-[30px] w-16 rounded-md" key={key} />
                    ))}
                </div>
                <Skeleton className="h-[30px] w-24 rounded-full" />
            </div>
        </div>
    );
}
