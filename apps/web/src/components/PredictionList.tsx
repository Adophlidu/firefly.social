'use client';

import { ScrollListKey, Source } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useInfiniteQuery } from '@tanstack/react-query';
import { uniqBy } from 'lodash-es';
import { useSearchParams } from 'next/navigation.js';
import { useCallback } from 'react';

import { ListInPage } from '#/components/ListInPage.js';
import { PredictionPolymarketListItem } from '#/components/Prediction/PredictionPolymarketListItem.js';
import { collapsePeriodicCryptoEvents } from '#/helpers/prediction/category/collapsePeriodicCryptoEvents.js';
import { usePolymarketListSportsPrices } from '#/hooks/prediction/usePolymarketListSportsPrices.js';
import { useFireflyAccountId } from '#/hooks/useFireflyAccountId.js';
import { useLocale } from '#/hooks/useLocale.js';
import { getEventList } from '#/providers/firefly/prediction/getEventList.js';
import type { PolymarketEventListData } from '#/providers/types/Firefly.js';

interface Props {
    source: string;
}

export function PredictionList({ source }: Props) {
    const locale = useLocale();
    const fireflyAccountId = useFireflyAccountId();
    const searchParams = useSearchParams();

    const subSlug = searchParams.get('subSlug') || undefined;
    const queryResult = useInfiniteQuery({
        queryKey: ['explore', 'bets', source, subSlug, locale, fireflyAccountId],
        queryFn: async ({ pageParam }) => {
            const indicator = createIndicator(undefined, pageParam);
            return getEventList({ slug: source, indicator, subSlug, locale });
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => {
            if (lastPage?.data.length === 0) return undefined;
            return lastPage?.nextIndicator?.id;
        },
        select: (data) =>
            // FW-8060: collapse periodic Up/Down windows (one card per coin × period) so the explore
            // list doesn't show N identically-titled `BTC Up or Down 15m` cards.
            collapsePeriodicCryptoEvents(
                uniqBy(
                    data.pages.flatMap((x) => x?.data || []),
                    'id',
                ),
            ),
    });

    const items = queryResult.data ?? [];
    const liveMarketPrices = usePolymarketListSportsPrices(items);

    const itemContent = useCallback(
        (_: number, data: PolymarketEventListData) => (
            <div className="pb-3">
                <PredictionPolymarketListItem
                    data={data}
                    liveMarketPrices={liveMarketPrices}
                    sportsCellClassName="hover:!bg-bg"
                    prefetch={false}
                />
            </div>
        ),
        [liveMarketPrices],
    );

    if (!queryResult.data && queryResult.isFetching) return <Loading />;

    return (
        <div className="px-4 py-2">
            <ListInPage
                queryResult={{ ...queryResult, data: items, isError: false }}
                source={Source.Prediction}
                VirtualListProps={{
                    listKey: `${ScrollListKey.Prediction}:explore:${source}`,
                    computeItemKey: (_, item) => item.id,
                    itemContent,
                }}
                NoResultsFallbackProps={{
                    message: <Trans>No predictions found</Trans>,
                }}
            />
        </div>
    );
}
