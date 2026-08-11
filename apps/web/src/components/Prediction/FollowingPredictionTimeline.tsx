'use client';

import { PredictionPlatform, ScrollListKey, Source } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';

import { ListInPage } from '#/components/ListInPage.js';
import { PredictionActivityItem } from '#/components/Prediction/PredictionActivityItem.js';
import { useLocale } from '#/hooks/useLocale.js';
import { getFollowingPredictionList } from '#/providers/firefly/prediction/getFollowingPredictionList.js';
import { captureFollowingPredictionsClick } from '#/providers/telemetry/capturePolymarketEvent.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

const PLATFORMS: PredictionPlatform[] = [PredictionPlatform.Polymarket];

function getPredictionActivityItem(index: number, activity: BetsActivity, onClick?: () => void) {
    return <PredictionActivityItem activity={activity} key={`${activity.slug}-${index}`} onLinkClick={onClick} />;
}

export function FollowingPredictionTimeline() {
    const locale = useLocale();
    const { currentProfileSession } = useFireflyProfileStore();

    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['bets', 'list', 'following', currentProfileSession?.profileId, locale],
        queryFn: async ({ pageParam }) => {
            const indicator = createIndicator(undefined, pageParam);
            try {
                return await getFollowingPredictionList({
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

    if (!queryResult.isFetchingNextPage && queryResult.isFetching) {
        return <Loading />;
    }

    return (
        <ListInPage
            source={Source.Prediction}
            key={Source.Prediction}
            queryResult={queryResult}
            VirtualListProps={{
                useWindowScroll: true,
                listKey: `${ScrollListKey.Prediction}:following`,
                computeItemKey: (index, activity) => `${activity.slug}-${index}`,
                itemContent: (index, activity) =>
                    getPredictionActivityItem(index, activity, captureFollowingPredictionsClick),
            }}
            NoResultsFallbackProps={{
                className: 'mt-20',
            }}
        />
    );
}
