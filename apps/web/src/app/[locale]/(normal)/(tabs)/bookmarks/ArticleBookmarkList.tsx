'use client';

import { ScrollListKey, Source } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useInfiniteQuery } from '@tanstack/react-query';
import { compact } from 'lodash-es';

import { ListInPage } from '#/components/ListInPage.js';
import { getArticleItemContent } from '#/components/VirtualList/getArticleItemContent.js';
import { useCurrentProfileIds } from '#/hooks/useCurrentProfile.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { getBookmarks } from '#/providers/firefly/article/getBookmarks.js';

export function ArticleBookmarkList() {
    const isLogin = useIsLoginFirefly();
    const profileIds = useCurrentProfileIds();
    const query = useInfiniteQuery({
        queryKey: ['posts', Source.Article, 'bookmark', profileIds],
        queryFn: async ({ pageParam }) => {
            if (!isLogin) return null;
            const result = await getBookmarks(createIndicator(undefined, pageParam));
            return result;
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => {
            if (lastPage?.data.length === 0) return;
            return lastPage?.nextIndicator?.id;
        },
        select: (data) => compact(data.pages.flatMap((x) => x?.data)),
    });

    if (!query.data && query.isFetching) return <Loading />;

    return (
        <ListInPage
            source={Source.Article}
            loginRequired
            key="article"
            queryResult={{ ...query, data: query.data ?? [], isError: false }}
            NoResultsFallbackProps={{ message: <Trans>No bookmarked articles yet</Trans> }}
            VirtualListProps={{
                listKey: `${ScrollListKey.Bookmark}:${Source.Article}`,
                computeItemKey: (index, article) => `${article.id}-${article.hash}-${index}`,
                itemContent: (index, article) =>
                    getArticleItemContent(index, article, `${ScrollListKey.Bookmark}:${Source.Article}`, {
                        isBookmark: true,
                    }),
            }}
        />
    );
}
