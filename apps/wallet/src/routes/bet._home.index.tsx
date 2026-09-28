import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';

import { BetError } from '#/components/Bet/BetError.js';
import { SettleResolvedMarketsSection } from '#/components/Bet/SettleResolvedMarketsSection.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';

function SkeletonLine({ className }: { className: string }) {
    return <div className={`animate-pulse rounded bg-lightBg ${className}`} />;
}

function PositionsSkeleton() {
    return (
        <div className="w-full p-4">
            <div className="w-full space-y-4 rounded-2xl bg-ui-v2-surface-base p-3">
                <div className="flex items-center gap-2">
                    <SkeletonLine className="size-11 rounded-xl" />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <SkeletonLine className="h-6 w-4/5" />
                        <SkeletonLine className="h-5 w-2/3" />
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <div className="flex w-[88px] flex-col gap-1">
                        <SkeletonLine className="h-5 w-14" />
                        <SkeletonLine className="h-5 w-10" />
                    </div>
                    <div className="flex w-[88px] flex-col gap-1">
                        <SkeletonLine className="h-5 w-14" />
                        <SkeletonLine className="h-5 w-12" />
                    </div>
                    <div className="flex flex-1 flex-col items-end gap-1">
                        <SkeletonLine className="h-5 w-24" />
                        <SkeletonLine className="h-5 w-16" />
                    </div>
                </div>

                <SkeletonLine className="h-11 w-full rounded-full" />
            </div>
        </div>
    );
}

const Positions = lazy(() => import('#/components/Bet/Positions.js').then((m) => ({ default: m.Positions })));

export const Route = createFileRoute('/bet/_home/')({
    component: BetHomePage,
    pendingComponent: PositionsSkeleton,
    errorComponent: BetError,
});

function SettleSection() {
    const { data: account } = useSuspenseQuery(getPolymarketAccountQueryOptions());
    const address = account?.proxyAddress;
    if (!address) return null;
    return (
        <div className="px-4 pt-4 empty:hidden">
            <SettleResolvedMarketsSection proxyAddress={address} key={address} />
        </div>
    );
}

export function BetHomePage() {
    return (
        <div className="w-full">
            <Suspense fallback={null}>
                <SettleSection />
            </Suspense>
            <Suspense fallback={<PositionsSkeleton />}>
                <Positions />
            </Suspense>
        </div>
    );
}
