import { memo } from 'react';

// Mirrors the ProfileCard / ChannelCard rows (avatar + name/handle, 2-line bio, stats, button) so nothing shifts on load.
export const EntityHoverCardSkeleton = memo(function EntityHoverCardSkeleton() {
    return (
        <div className="flex w-[350px] animate-pulse flex-col gap-3 rounded-2xl bg-primaryBottom p-4 dark:shadow-primaryDark">
            <div className="flex items-center gap-3">
                <div className="size-14 shrink-0 rounded-full bg-third" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex h-6 items-center">
                        <div className="h-4 w-32 rounded bg-third" />
                    </div>
                    <div className="flex h-5 items-center">
                        <div className="h-3.5 w-24 rounded bg-third" />
                    </div>
                </div>
            </div>
            <div className="flex flex-col">
                <div className="flex h-5 items-center">
                    <div className="h-3.5 w-full rounded bg-third" />
                </div>
                <div className="flex h-5 items-center">
                    <div className="h-3.5 w-2/3 rounded bg-third" />
                </div>
            </div>
            <div className="flex h-5 items-center">
                <div className="h-3.5 w-40 rounded bg-third" />
            </div>
            <div className="h-9 w-full rounded-lg bg-third" />
        </div>
    );
});
