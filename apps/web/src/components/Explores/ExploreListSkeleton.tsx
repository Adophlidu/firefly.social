import { classNames } from '@dimensiondev/utils/classNames';
import { memo } from 'react';

const SKELETON_ITEM_KEYS = ['first', 'second', 'third'] as const;

function SkeletonBlock({ className }: { className: string }) {
    return <div className={classNames('rounded bg-bg', className)} />;
}

export const ExploreListSkeleton = memo(function ExploreListSkeleton() {
    return (
        <div className="animate-pulse px-4 py-2" data-page-loading role="status" aria-label="Loading">
            {SKELETON_ITEM_KEYS.map((key) => (
                <div className="pb-3" key={key}>
                    <div className="flex min-h-[190px] flex-col gap-3 rounded-2xl border border-secondaryLine bg-primaryBottom p-4">
                        <div className="flex items-center gap-2">
                            <SkeletonBlock className="size-10 shrink-0" />
                            <div className="flex min-w-0 flex-1 flex-col gap-2">
                                <SkeletonBlock className="h-5 w-3/4" />
                                <SkeletonBlock className="h-3 w-1/3" />
                            </div>
                        </div>
                        <div className="flex flex-1 flex-col gap-3">
                            <div className="flex items-center justify-between">
                                <SkeletonBlock className="h-4 w-20" />
                                <SkeletonBlock className="h-4 w-20" />
                            </div>
                            <SkeletonBlock className="h-1 w-full" />
                            <div className="flex gap-2">
                                <SkeletonBlock className="h-10 flex-1" />
                                <SkeletonBlock className="h-10 flex-1" />
                            </div>
                            <SkeletonBlock className="h-3 w-24" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
});
