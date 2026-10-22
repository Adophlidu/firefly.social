export function EventSkeleton() {
    return (
        <div className="space-y-3">
            <div className="flex h-5 w-full items-center justify-between">
                <div className="bg-skeleton h-5 w-1/4 rounded" />
                <div className="bg-skeleton h-4 w-12 rounded" />
            </div>
            <div className="bg-skeleton h-4 w-3/4 rounded" />
            <div className="bg-skeleton h-4 w-1/2 rounded" />
        </div>
    );
}

/** Mirrors CalendarCard's layout (tabs 40 + week strip 110 + panel 451, plus borders) so the swap does not shift. */
export function CalendarCardSkeleton() {
    return (
        <div className="border-line relative flex h-[605px] w-full animate-pulse flex-col rounded-xl border motion-reduce:animate-none">
            <div className="border-line flex h-[41px] shrink-0 border-b px-1">
                <div className="flex flex-1 items-center justify-center">
                    <div className="bg-skeleton h-4 w-12 rounded" />
                </div>
                <div className="flex flex-1 items-center justify-center">
                    <div className="bg-skeleton h-4 w-14 rounded" />
                </div>
            </div>
            <div className="flex h-[110px] shrink-0 flex-col gap-2 p-3">
                <div className="flex h-7 items-center justify-between pl-1">
                    <div className="bg-skeleton h-3.5 w-24 rounded" />
                    <div className="bg-skeleton size-7 rounded-full" />
                </div>
                <div className="grid grid-cols-7">
                    {Array.from({ length: 7 }).map((_, index) => (
                        <div key={index} className="flex flex-col items-center gap-1">
                            <div className="bg-skeleton h-3.5 w-6 rounded" />
                            <div className="bg-skeleton size-8 rounded-full" />
                        </div>
                    ))}
                </div>
            </div>
            <div className="border-line flex flex-col gap-8 border-t px-4 pt-4">
                {Array.from({ length: 4 }).map((_, index) => {
                    return <EventSkeleton key={index} />;
                })}
            </div>
        </div>
    );
}
