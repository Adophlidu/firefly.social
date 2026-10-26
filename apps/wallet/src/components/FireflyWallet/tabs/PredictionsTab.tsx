import { EMPTY_LIST } from '@dimensiondev/constants';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { Trans } from '@lingui/react/macro';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { memo, type ReactNode, Suspense } from 'react';
import type { Address } from 'viem';

import { PositionCard } from '#/components/Bet/PositionCard.js';
import { SettleResolvedMarketsSection } from '#/components/Bet/SettleResolvedMarketsSection.js';
import { TabEmptyState } from '#/components/FireflyWallet/TabEmptyState.js';
import { useLocale } from '#/helpers/getCookies.js';
import {
    filterSoldPositions,
    getPositionsQueryKeys,
    getSoldPositionsQueryKey,
    type SoldPositionMatcher,
} from '#/helpers/polymarketPositionsCache.js';
import { mapPolymarketV2ToLegacy, type PolymarketPosition } from '#/providers/types/Firefly.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

const PAGE_SIZE = 20;
/** Rows shown before the "Show all" affordance takes over (Figma 2344:2558). */
const PREVIEW_COUNT = 3;
/** Placeholder keeping query keys typed when no Polymarket account exists (queries are disabled then). */
const ZERO_PROXY_ADDRESS = '0x0000000000000000000000000000000000000000' as Address;

function ShowAllButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
    return (
        <button
            type="button"
            className="mx-4 mt-2 inline-flex h-9 items-center gap-1.5 rounded-full bg-ui-v2-surface-base px-3 text-sm font-medium text-main duration-100 hover:opacity-80"
            onClick={onClick}
        >
            {children}
            <ChevronDownIcon width={14} height={14} />
        </button>
    );
}

/**
 * Predictions tab of the wallets home: settle section plus a preview of open
 * positions, "Show all" opening the full Polymarket account page.
 */
export const PredictionsTab = memo(function PredictionsTab() {
    const navigate = useNavigate();
    const locale = useLocale();
    const { data: account, isLoading: isLoadingAccount } = useQuery(getPolymarketAccountQueryOptions());
    const proxyAddress = account?.proxyAddress;
    // Placeholder keeps the (shared) query-key helpers typed; the queries are
    // disabled while no Polymarket account exists.
    const queryProxyAddress = proxyAddress ?? ZERO_PROXY_ADDRESS;

    const { data: soldPositions = EMPTY_LIST } = useQuery<SoldPositionMatcher[]>({
        queryKey: getSoldPositionsQueryKey(queryProxyAddress),
        queryFn: () => [],
        staleTime: Number.POSITIVE_INFINITY,
    });

    const positionsQuery = useInfiniteQuery({
        queryKey: getPositionsQueryKeys(queryProxyAddress).current,
        initialPageParam: 0,
        enabled: Boolean(proxyAddress),
        async queryFn({ pageParam }) {
            const positions = await getFireflyEndpoint().getPolymarketV2CurrentPositions(queryProxyAddress, {
                offset: pageParam as number,
                limit: PAGE_SIZE,
                sortBy: 'CURRENT',
                sortDirection: 'DESC',
                locale,
            });
            return {
                data: (positions ?? []).map((p) => mapPolymarketV2ToLegacy(p, false)),
                nextOffset:
                    (positions?.length ?? 0) >= PAGE_SIZE
                        ? (pageParam as number) + (positions?.length ?? 0)
                        : undefined,
            };
        },
        getNextPageParam: (lastPage) => lastPage.nextOffset,
        select: (data) => data.pages.flatMap((p) => p.data || []).filter((x) => x.shares > 0),
    });

    const positions = filterSoldPositions(positionsQuery.data ?? EMPTY_LIST, soldPositions);
    const isLoading = isLoadingAccount || positionsQuery.isLoading;

    if (isLoading) {
        return (
            <div className="w-full px-4 py-3">
                <Skeleton className="h-28 rounded-xl" />
            </div>
        );
    }

    if (!proxyAddress || !positions.length) return <TabEmptyState />;

    return (
        <div className="w-full pt-2">
            <div className="px-4 pb-3 pt-2 empty:hidden">
                <Suspense fallback={null}>
                    <SettleResolvedMarketsSection proxyAddress={proxyAddress} key={proxyAddress} />
                </Suspense>
            </div>
            {positions.slice(0, PREVIEW_COUNT).map((position: PolymarketPosition, index: number) => (
                <div className="px-4 pb-3 pt-2" key={position.Id || position.tokenId || index}>
                    <PositionCard position={position} />
                </div>
            ))}
            <ShowAllButton onClick={() => navigate({ to: '/bet' })}>
                <Trans>Show all</Trans>
            </ShowAllButton>
        </div>
    );
});
