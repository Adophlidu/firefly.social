'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { ScrollListKey, Source, TrendingType } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Trans } from '@lingui/react/macro';
import { useInfiniteQuery } from '@tanstack/react-query';

import { ListInPage } from '#/components/ListInPage.js';
import { type TokenTrendingData, TokenTrendingListItem } from '#/components/TokenTrendingListItem.js';
import { resolveCoinGeckoNetwork } from '#/helpers/resolveCoinGeckoNetwork.js';
import { getHiddenTokenKey } from '#/helpers/resolveTokenHoldersTarget.js';
import { useHiddenTokens } from '#/hooks/useHiddenTokens.js';
import { getNewestTokens } from '#/providers/firefly/endpoint/getNewestTokens.js';
import { getStockTokens } from '#/providers/firefly/endpoint/getStockTokens.js';
import { getTopSearchTokens } from '#/providers/firefly/endpoint/getTopSearchTokens.js';
import { getTrendingTokens } from '#/providers/firefly/endpoint/getTrendingTokens.js';
import { useExploreTrendingFilterStore } from '#/store/useExploreTrendingFilterStore.js';

interface Props {
    type: TrendingType;
}

function getTokenTrendingItemContent(_: number, data: TokenTrendingData) {
    return <TokenTrendingListItem key={`${data.address}-${data.chainId}`} data={data} />;
}

export function TokenTrendingList(props: Props) {
    const { selectedChainId, selectedTimeRange } = useExploreTrendingFilterStore();
    const { hiddenKeys } = useHiddenTokens();

    const queryResult = useInfiniteQuery({
        queryKey: ['explore-trending', props.type, selectedChainId, selectedTimeRange],
        queryFn: async ({ pageParam }) => {
            const indicator = createIndicator(undefined, pageParam);
            const type = props.type;

            switch (type) {
                case TrendingType.Trending: {
                    return getTrendingTokens({
                        network: selectedChainId ? resolveCoinGeckoNetwork(selectedChainId) : undefined,
                        sort: selectedTimeRange,
                        indicator,
                    });
                }
                case TrendingType.Stocks:
                    return getStockTokens({
                        sort: selectedTimeRange,
                        indicator,
                    });
                case TrendingType.Newest:
                    return getNewestTokens({
                        network: selectedChainId ? resolveCoinGeckoNetwork(selectedChainId) : undefined,
                        indicator,
                    });
                case TrendingType.TopSearches:
                    return getTopSearchTokens({ indicator });

                default:
                    safeUnreachable(type);
                    return createPageable<TokenTrendingData>(EMPTY_LIST, indicator);
            }
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => {
            if (lastPage?.data.length === 0) return undefined;
            return lastPage?.nextIndicator?.id;
        },
        select: (data) =>
            // Hidden tokens are filtered at select time — the shared trending cache stays untouched.
            // CEX rows without an on-chain address are never in the hidden set and stay visible.
            data.pages
                .flatMap((x) => x?.data || [])
                .filter((x) => !(x.address && hiddenKeys.has(getHiddenTokenKey(x.chainId, x.address)))),
        networkMode: 'always',
        staleTime: 0,
        gcTime: 0,
    });

    const listKey = `${ScrollListKey.TokenTrending}:${props.type}:${selectedChainId}:${selectedTimeRange}`;

    if (!queryResult.data && queryResult.isFetching) return <Loading />;

    return (
        <div>
            <div className="mt-3 flex px-4">
                <div className="font-inter text-small leading-[17px] text-secondary">
                    <Trans>Volume · MC</Trans>
                </div>
                <div className="ml-auto text-right font-inter text-small leading-[17px] text-secondary">
                    <Trans>Price · Change</Trans>
                </div>
            </div>

            <ListInPage
                source={Source.Tokens}
                queryResult={{ ...queryResult, data: queryResult.data ?? [], isError: false }}
                VirtualListProps={{
                    listKey,
                    computeItemKey: (index, item) => `${item.address}-${item.chainId}-${index}`,
                    itemContent: getTokenTrendingItemContent,
                }}
                NoResultsFallbackProps={{
                    message: <Trans>No tokens found</Trans>,
                }}
            />
        </div>
    );
}
