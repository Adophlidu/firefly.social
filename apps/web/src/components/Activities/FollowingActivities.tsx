'use client';

import { AsyncStatus, ScrollListKey, Source } from '@dimensiondev/enums';
import { useMultiInfiniteQueryPageable } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import { Trans } from '@lingui/react/macro';

import { getFollowingActivities } from '#/components/Activities/getActivities.js';
import { getActivitiesItemContent } from '#/components/Activities/getActivitiesItemContent.js';
import { FeedLoadingIndicator } from '#/components/FeedLoadingIndicator.js';
import { ListInPage } from '#/components/ListInPage.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { HOME_PERSONALIZED_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';
import { followingQueryKeys, resolveFollowingQueryScope } from '#/helpers/followingQueryKeys.js';
import { getHomeActivityPlatforms } from '#/helpers/homeFeedParams.js';
import { useHomeActivityPlatformParams } from '#/hooks/useHomeFeedParams.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

const AVAILABLE_PLATFORMS = getHomeActivityPlatforms(false);

function FollowingActivitiesTimeline({ scope }: { scope: string }) {
    const { activePlatforms, selectedPlatforms } = useHomeActivityPlatformParams(AVAILABLE_PLATFORMS);
    const requestPlatforms = selectedPlatforms.length ? activePlatforms : undefined;

    const queryResult = useMultiInfiniteQueryPageable(
        followingQueryKeys.activities(scope, activePlatforms, selectedPlatforms),
        ([Source.Article, Source.DAOs] as const).map((source) => ({
            key: source,
            timeout: HOME_PERSONALIZED_FEED_TIMEOUT_MS,
            queryFn({ pageParam, signal }) {
                return getFollowingActivities(source, requestPlatforms, pageParam, { signal });
            },
        })),
        (data) => {
            return data.pages.flatMap((page) =>
                page.data.concat().sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0)),
            );
        },
        { throwOnAllFailed: true },
    );

    return (
        <ListInPage
            source={Source.Wallet}
            queryResult={queryResult}
            NoResultsFallbackProps={{ message: <Trans>No activities from people you follow yet</Trans> }}
            VirtualListProps={{
                listKey: `${ScrollListKey.Activities}:following:${scope}`,
                computeItemKey: (index, item) => `${item.id}-${index}`,
                itemContent: (index, item) =>
                    getActivitiesItemContent(index, item, `${ScrollListKey.Activities}:following:${scope}`),
            }}
        />
    );
}

export function FollowingActivities() {
    const hydrated = usePersistHydrated(useFireflyProfileStore);
    const status = useFireflyProfileStore.use.status();
    const session = useFireflyProfileStore.use.currentProfileSession();

    if (!hydrated || status !== AsyncStatus.Idle) return <FeedLoadingIndicator />;
    if (!session) return <NotLoginFallback source={Source.DAOs} />;

    return <FollowingActivitiesTimeline scope={resolveFollowingQueryScope(session.profileId)} />;
}
