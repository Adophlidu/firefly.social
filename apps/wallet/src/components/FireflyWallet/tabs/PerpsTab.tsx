import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { getPerpsDexes } from '@dimensiondev/perps/getPerpsDexes';
import { sortPerpsOrdersNewestFirst } from '@dimensiondev/perps/perpsAccountOrdering';
import { pickRawAssetCtxForCoin, resolveCoinStatic } from '@dimensiondev/perps-core';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import {
    perpsAccountQueryOptions,
    type PerpsAddress,
    perpsOpenOrdersQueryOptions,
    usePerpsClient,
    usePerpsMarkets,
} from '@dimensiondev/perps-react';
import { Trans } from '@lingui/react/macro';
import { useQueries } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { memo, useMemo } from 'react';

import { TabEmptyState } from '#/components/FireflyWallet/TabEmptyState.js';
import { PositionCard } from '#/components/Perps/PositionCard.js';
import { usePerpsAccountSubscriptions } from '#/components/Perps/usePerpsAccountSubscriptions.js';
import { useCachedEvmAddress } from '#/hooks/useCachedWalletAddresses.js';

/** Rows shown before the "Show all" affordance takes over. */
const PREVIEW_COUNT = 3;

/**
 * Perps tab of the wallets home: the shared position cards (collapsed by
 * default, Jira: 列表项与业务线持仓组件完全对齐) with a "Show all" link into the
 * full perps account page.
 */
export const PerpsTab = memo(function PerpsTab() {
    const navigate = useNavigate();
    const address = useCachedEvmAddress();
    const client = usePerpsClient();
    const markets = usePerpsMarkets();
    const assetContexts = usePerpsAccountSubscriptions(address as PerpsAddress | undefined);
    const dexes = useMemo(() => getPerpsDexes(markets.data), [markets.data]);
    const szDecimalsByCoin = useMemo(
        () =>
            new Map(
                (markets.data ?? []).flatMap((metadata) =>
                    metadata.universe.map((coin) => [coin.name, coin.szDecimals] as const),
                ),
            ),
        [markets.data],
    );
    const markPriceByCoin = useMemo(() => {
        const marketMetadata = markets.data;
        if (!marketMetadata) return new Map<string, string>();
        return new Map(
            marketMetadata.flatMap((metadata) =>
                metadata.universe.flatMap(({ name }) => {
                    const staticPart = resolveCoinStatic(marketMetadata, name);
                    if (!staticPart) return [];
                    const markPrice = pickRawAssetCtxForCoin(
                        assetContexts,
                        staticPart.dex,
                        staticPart.coinIndexInUniverse,
                    )?.markPx;
                    return markPrice ? [[name, markPrice] as const] : [];
                }),
            ),
        );
    }, [assetContexts, markets.data]);
    const queryAddress = (address ?? '0x0000000000000000000000000000000000000000') as PerpsAddress;

    const accountQueries = useQueries({
        queries: dexes.map((dex) => ({
            ...perpsAccountQueryOptions(client, queryAddress, dex),
            enabled: Boolean(address),
            staleTime: Number.POSITIVE_INFINITY,
        })),
    });
    const orderQueries = useQueries({
        queries: dexes.map((dex) => ({
            ...perpsOpenOrdersQueryOptions(client, queryAddress, dex),
            enabled: Boolean(address),
            staleTime: Number.POSITIVE_INFINITY,
        })),
    });

    const positions = useMemo(
        () => accountQueries.flatMap((query) => query.data?.assetPositions ?? []),
        [accountQueries],
    );
    const openOrders = useMemo(
        () => sortPerpsOrdersNewestFirst(orderQueries.flatMap((query) => query.data ?? [])),
        [orderQueries],
    );
    const isLoading = markets.isPending || accountQueries.some((query) => query.isPending);

    if (isLoading) {
        return (
            <div className="w-full px-4 py-3">
                <Skeleton className="h-16 rounded-xl" />
            </div>
        );
    }
    if (!positions.length) return <TabEmptyState />;

    return (
        <div className="w-full px-4 pt-3">
            <div className="space-y-3">
                {positions.slice(0, PREVIEW_COUNT).map(({ position }) => {
                    const szDecimals = szDecimalsByCoin.get(position.coin);
                    return szDecimals === undefined ? null : (
                        <PositionCard
                            key={position.coin}
                            position={position}
                            orders={openOrders}
                            szDecimals={szDecimals}
                            markPrice={markPriceByCoin.get(position.coin)}
                            onViewOrders={() => navigate({ to: '/perps' })}
                        />
                    );
                })}
            </div>
            <button
                type="button"
                className="mx-4 mt-2 inline-flex h-9 items-center gap-1.5 rounded-full bg-ui-v2-surface-base px-3 text-sm font-medium text-main duration-100 hover:opacity-80"
                onClick={() => navigate({ to: '/perps' })}
            >
                <Trans>Show all</Trans>
                <ChevronDownIcon width={14} height={14} />
            </button>
        </div>
    );
});
