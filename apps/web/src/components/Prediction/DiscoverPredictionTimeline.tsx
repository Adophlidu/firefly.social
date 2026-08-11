'use client';

import { PredictionPlatform, ScrollListKey, Source } from '@dimensiondev/enums';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';

import { ListInPage } from '#/components/ListInPage.js';
import { PredictionActivityItem } from '#/components/Prediction/PredictionActivityItem.js';
import { useLocale } from '#/hooks/useLocale.js';
import { getDiscoverPredictionList } from '#/providers/firefly/prediction/getDiscoverPredictionList.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';

const PLATFORMS: PredictionPlatform[] = [PredictionPlatform.Polymarket];

function getPredictionActivityItem(index: number, activity: BetsActivity, onClick?: () => void) {
    return <PredictionActivityItem activity={activity} key={`${activity.slug}-${index}`} onLinkClick={onClick} />;
}

export function DiscoverPredictionTimeline() {
    const locale = useLocale();

    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['bets', 'list', 'discover', locale],
        queryFn: async ({ pageParam }) => {
            const indicator = createIndicator(undefined, pageParam);
            try {
                return await getDiscoverPredictionList({
                    indicator,
                    platforms: PLATFORMS,
                    locale,
                });
            } catch {
                return createPageable([], indicator);
            }
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage.nextIndicator?.id,
        select: (data) => data.pages.flatMap((x) => x.data),
    });

    return (
        <ListInPage
            source={Source.Prediction}
            key={Source.Prediction}
            queryResult={queryResult}
            VirtualListProps={{
                useWindowScroll: true,
                listKey: `${ScrollListKey.Prediction}:discover`,
                computeItemKey: (index, activity) => `${activity.slug}-${index}`,
                itemContent: (index, activity) => getPredictionActivityItem(index, activity),
            }}
            NoResultsFallbackProps={{
                className: 'mt-20',
            }}
        />
    );
}
