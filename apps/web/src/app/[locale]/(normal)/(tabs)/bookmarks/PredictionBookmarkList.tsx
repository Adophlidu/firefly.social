import { PredictionPlatform, ScrollListKey, Source } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useInfiniteQuery } from '@tanstack/react-query';
import { compact } from 'lodash-es';

import { ListInPage } from '#/components/ListInPage.js';
import { PredictionActivityItem } from '#/components/Prediction/PredictionActivityItem.js';
import { useCurrentProfileIds } from '#/hooks/useCurrentProfile.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { getBetBookmarks } from '#/providers/firefly/endpoint/getBetBookmarks.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';

function getPredictionActivityItem(index: number, activity: BetsActivity, onClick?: () => void) {
    return <PredictionActivityItem activity={activity} key={`${activity.slug}-${index}`} onLinkClick={onClick} />;
}

export function PredictionBookmarkList() {
    const isLogin = useIsLoginFirefly();
    const profileIds = useCurrentProfileIds();

    const query = useInfiniteQuery({
        queryKey: ['bookmarks', Source.Prediction, profileIds],
        queryFn: async ({ pageParam }) => {
            if (!isLogin) return;
            return getBetBookmarks(createIndicator(undefined, pageParam));
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => {
            if (lastPage?.data.length === 0) return;
            return lastPage?.nextIndicator?.id;
        },
        // Old bookmarks can point at platforms Firefly no longer supports. Filtered here, not in
        // the fetcher, because an empty page would stop pagination.
        select: (data) =>
            compact(data.pages.flatMap((x) => x?.data)).filter(
                (x) => !x.platform || x.platform === PredictionPlatform.Polymarket,
            ),
    });

    if (!query.data && query.isFetching) return <Loading />;

    return (
        <ListInPage
            source={Source.Prediction}
            loginRequired
            key="bets"
            queryResult={{ ...query, data: query.data ?? [], isError: false }}
            NoResultsFallbackProps={{ message: <Trans>No bookmarked predictions yet</Trans> }}
            VirtualListProps={{
                listKey: `${ScrollListKey.Bookmark}:${Source.Prediction}`,
                computeItemKey: (index, item) => `${item.slug}-${index}`,
                itemContent: (index, item) => getPredictionActivityItem(index, item),
            }}
        />
    );
}
