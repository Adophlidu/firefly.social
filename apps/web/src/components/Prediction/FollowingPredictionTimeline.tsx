'use client';

import { AsyncStatus, PredictionPlatform, ScrollListKey, Source } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';

import { FollowingFeedSkeleton } from '#/components/FollowingFeedSkeleton.js';
import { ListInPage } from '#/components/ListInPage.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { PredictionActivityItem } from '#/components/Prediction/PredictionActivityItem.js';
import { HOME_PERSONALIZED_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';
import { followingQueryKeys, resolveFollowingQueryScope } from '#/helpers/followingQueryKeys.js';
import { withDeadline } from '#/helpers/withDeadline.js';
import { useLocale } from '#/hooks/useLocale.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { getFollowingPredictionList } from '#/providers/firefly/prediction/getFollowingPredictionList.js';
import { captureFollowingPredictionsClick } from '#/providers/telemetry/capturePolymarketEvent.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

const PLATFORMS: PredictionPlatform[] = [PredictionPlatform.Polymarket];

function getPredictionActivityItem(index: number, activity: BetsActivity, onClick?: () => void) {
    return <PredictionActivityItem activity={activity} key={`${activity.slug}-${index}`} onLinkClick={onClick} />;
}

function FollowingPredictionTimelineContent({ scope }: { scope: string }) {
    const locale = useLocale();

    const queryResult = useSuspenseInfiniteQuery({
        queryKey: followingQueryKeys.prediction(scope, locale),
        queryFn: async ({ pageParam, signal: parentSignal }) => {
            const indicator = createIndicator(undefined, pageParam);
            const result = await withDeadline(
                (signal) =>
                    getFollowingPredictionList({
                        indicator,
                        platforms: PLATFORMS,
                        locale,
                        signal,
                    }),
                HOME_PERSONALIZED_FEED_TIMEOUT_MS,
                parentSignal,
            );
            if (!result.done) throw new DOMException('The prediction request timed out.', 'TimeoutError');
            return result.value;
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
                listKey: `${ScrollListKey.Prediction}:following:${scope}`,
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

export function FollowingPredictionTimeline() {
    const hydrated = usePersistHydrated(useFireflyProfileStore);
    const status = useFireflyProfileStore.use.status();
    const session = useFireflyProfileStore.use.currentProfileSession();

    if (!hydrated || status !== AsyncStatus.Idle) return <FollowingFeedSkeleton />;
    if (!session) return <NotLoginFallback source={Source.Prediction} />;

    return <FollowingPredictionTimelineContent scope={resolveFollowingQueryScope(session.profileId)} />;
}
