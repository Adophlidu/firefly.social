const PROFILE_FEED_SKELETON_ITEMS = [0, 1, 2];

export function ProfileFeedSkeleton() {
    return (
        <div
            className="animate-pulse divide-y divide-gray-100 dark:divide-gray-800"
            data-page-loading
            role="status"
            aria-label="Loading"
        >
            {PROFILE_FEED_SKELETON_ITEMS.map((item) => (
                <div key={item} className="grid grid-cols-[40px_minmax(0,1fr)] gap-3 px-4 py-3">
                    <div className="size-10 rounded-full bg-gray-100 dark:bg-gray-800" />
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <div className="h-3 w-24 rounded bg-gray-100 dark:bg-gray-800" />
                            <div className="h-3 w-16 rounded bg-gray-100 dark:bg-gray-800" />
                        </div>
                        <div className="mt-3 space-y-2">
                            <div className="h-3 w-full rounded bg-gray-100 dark:bg-gray-800" />
                            <div className="h-3 w-5/6 rounded bg-gray-100 dark:bg-gray-800" />
                            <div className="h-3 w-2/3 rounded bg-gray-100 dark:bg-gray-800" />
                        </div>
                        <div className="mt-4 flex gap-8">
                            <div className="h-3 w-10 rounded bg-gray-100 dark:bg-gray-800" />
                            <div className="h-3 w-10 rounded bg-gray-100 dark:bg-gray-800" />
                            <div className="h-3 w-10 rounded bg-gray-100 dark:bg-gray-800" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

export function ProfileBodySkeleton() {
    return (
        <>
            <div aria-hidden className="mx-4 mb-2 animate-pulse rounded-lg bg-gray-50 p-4 dark:bg-gray-900">
                <div className="grid grid-cols-[40px_minmax(0,1fr)] gap-3">
                    <div className="size-10 rounded-full bg-gray-200 dark:bg-gray-800" />
                    <div className="min-w-0">
                        <div className="flex items-center justify-between gap-3">
                            <div className="h-5 w-32 rounded bg-gray-200 dark:bg-gray-800" />
                            <div className="h-8 w-20 rounded-lg bg-gray-200 dark:bg-gray-800" />
                        </div>
                        <div className="mt-2 h-3 w-24 rounded bg-gray-200 dark:bg-gray-800" />
                        <div className="mt-3 h-3 w-full rounded bg-gray-200 dark:bg-gray-800" />
                        <div className="mt-2 h-3 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />
                        <div className="mt-3 flex gap-4">
                            <div className="h-3 w-20 rounded bg-gray-200 dark:bg-gray-800" />
                            <div className="h-3 w-20 rounded bg-gray-200 dark:bg-gray-800" />
                        </div>
                    </div>
                </div>
            </div>
            <ProfileFeedSkeleton />
        </>
    );
}

export function ProfileLayoutSkeleton() {
    return (
        <div aria-busy="true">
            <div aria-hidden className="animate-pulse">
                <div className="flex h-14 items-center gap-3 px-4">
                    <div className="size-8 rounded-lg bg-gray-100 dark:bg-gray-800" />
                    <div className="h-4 w-28 rounded bg-gray-100 dark:bg-gray-800" />
                </div>
                <div className="flex gap-3 overflow-hidden px-4 py-3">
                    <div className="size-8 shrink-0 rounded-full bg-gray-100 dark:bg-gray-800" />
                    <div className="size-8 shrink-0 rounded-full bg-gray-100 dark:bg-gray-800" />
                    <div className="size-8 shrink-0 rounded-full bg-gray-100 dark:bg-gray-800" />
                    <div className="size-8 shrink-0 rounded-full bg-gray-100 dark:bg-gray-800" />
                </div>
            </div>
            <ProfileBodySkeleton />
        </div>
    );
}
