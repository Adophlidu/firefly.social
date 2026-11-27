'use client';

import { AsyncStatus, PredictionPlatform, ScrollListKey, Source } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useInfiniteQuery } from '@tanstack/react-query';

import { FeedLoadingIndicator } from '#/components/FeedLoadingIndicator.js';
import { ListInPage } from '#/components/ListInPage.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { PredictionActivityItem } from '#/components/Prediction/PredictionActivityItem.js';
import { HOME_PERSONALIZED_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';
import { followingQueryKeys, resolveFollowingQueryScope } from '#/helpers/followingQueryKeys.js';
import { withDeadline } from '#/helpers/withDeadline.js';
import { useLocale } from '#/hooks/useLocale.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { getFollowingBetsFeed } from '#/providers/firefly/feed/getFollowingBetsFeed.js';
import { captureFollowingPredictionsClick } from '#/providers/telemetry/capturePolymarketEvent.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

const PLATFORMS: PredictionPlatform[] = [PredictionPlatform.Polymarket];

function getPredictionActivityItem(index: number, activity: BetsActivity, onClick?: () => void) {
    return <PredictionActivityItem activity={activity} key={`${activity.slug}-${index}`} onLinkClick={onClick} />;
}

function FollowingPredictionTimelineContent({ scope }: { scope: string }) {
    const locale = useLocale();

    const query = useInfiniteQuery({
        queryKey: followingQueryKeys.prediction(scope, locale),
        queryFn: async ({ pageParam, signal: parentSignal }) => {
            const indicator = createIndicator(undefined, pageParam);
            const result = await withDeadline(
                (signal) =>
                    getFollowingBetsFeed({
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

    if (!query.data && query.isFetching) return <FeedLoadingIndicator />;
    if (query.data && !query.isFetchingNextPage && query.isFetching) return <Loading />;

    // A failed or timed-out feed reads as an empty list, same as the other Following tabs.
    const queryResult = { ...query, data: query.data ?? [], isError: false };

    return (
        <ListInPage
            source={Source.Prediction}
            key={Source.Prediction}
            queryResult={queryResult}
            NoResultsFallbackProps={{ message: <Trans>No predictions from people you follow yet</Trans> }}
            VirtualListProps={{
                useWindowScroll: true,
                listKey: `${ScrollListKey.Prediction}:following:${scope}`,
                computeItemKey: (index, activity) => `${activity.slug}-${index}`,
                itemContent: (index, activity) =>
                    getPredictionActivityItem(index, activity, captureFollowingPredictionsClick),
            }}
        />
    );
}

export function FollowingPredictionTimeline() {
    const hydrated = usePersistHydrated(useFireflyProfileStore);
    const status = useFireflyProfileStore.use.status();
    const session = useFireflyProfileStore.use.currentProfileSession();

    if (!hydrated || status !== AsyncStatus.Idle) return <FeedLoadingIndicator />;
    if (!session) return <NotLoginFallback source={Source.Prediction} />;

    return <FollowingPredictionTimelineContent scope={resolveFollowingQueryScope(session.profileId)} />;
}
