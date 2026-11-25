'use client';

import { ScrollListKey, Source } from '@dimensiondev/enums';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { compact } from 'lodash-es';

import { ListInPage } from '#/components/ListInPage.js';
import { getSnapshotItemContent } from '#/components/VirtualList/getSnapshotItemContent.js';
import { useCurrentProfileIds } from '#/hooks/useCurrentProfile.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { getSnapshotBookmarks } from '#/providers/firefly/endpoint/getSnapshotBookmarks.js';

export function SnapshotBookmarkList() {
    const isLogin = useIsLoginFirefly();
    const profileIds = useCurrentProfileIds();

    const query = useSuspenseInfiniteQuery({
        queryKey: ['snapshots', Source.DAOs, 'bookmark', profileIds],
        queryFn: async ({ pageParam }) => {
            if (!isLogin) return null;
            const result = await getSnapshotBookmarks(createIndicator(undefined, pageParam));
            return result;
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => {
            if (lastPage?.data.length === 0) return;
            return lastPage?.nextIndicator?.id;
        },
        select: (data) => compact(data.pages.flatMap((x) => x?.data)),
    });

    return (
        <ListInPage
            source={Source.DAOs}
            queryResult={query}
            NoResultsFallbackProps={{ message: <Trans>No bookmarked proposals yet</Trans> }}
            loginRequired
            VirtualListProps={{
                listKey: `${ScrollListKey.Following}:${Source.DAOs}`,
                computeItemKey: (index, snapshot) => `${snapshot.id}-${index}`,
                itemContent: (index, snapshot) => getSnapshotItemContent(index, snapshot),
            }}
        />
    );
}
