'use client';

import { ScrollListKey, Source } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useInfiniteQuery } from '@tanstack/react-query';
import { compact } from 'lodash-es';

import { ListInPage } from '#/components/ListInPage.js';
import { BookmarkedTokenItem } from '#/components/Token/BookmarkedTokenItem.js';
import { useCurrentProfileIds } from '#/hooks/useCurrentProfile.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { getTokenBookmarks } from '#/providers/firefly/endpoint/getTokenBookmarks.js';
import type { Bookmarkable, TokenWithMarketData } from '#/providers/types/Firefly.js';

function getTokenItemContent(token: Bookmarkable<TokenWithMarketData>) {
    return <BookmarkedTokenItem className="border-b border-line p-4" token={token} showMarketInfo />;
}

function ListHeader() {
    return (
        <div className="mt-3 flex px-4">
            <div className="font-inter text-small leading-[17px] text-secondary">
                <Trans>Volume(24h) · Market Cap</Trans>
            </div>
            <div className="ml-auto text-right font-inter text-small leading-[17px] text-secondary">
                <Trans>Price · Change(24h)</Trans>
            </div>
        </div>
    );
}

const TokenBookmarkListComponents = {
    Header: ListHeader,
};

export function TokenBookmarkList() {
    const isLogin = useIsLogin();
    const profileIds = useCurrentProfileIds();

    const query = useInfiniteQuery({
        queryKey: ['bookmarks', Source.Tokens, profileIds],
        queryFn: async ({ pageParam }) => {
            if (!isLogin) return;

            return getTokenBookmarks(createIndicator(undefined, pageParam));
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
            source={Source.Tokens}
            loginRequired
            key="tokens"
            queryResult={{ ...query, data: query.data ?? [], isError: false }}
            VirtualListProps={{
                listKey: `${ScrollListKey.Bookmark}:${Source.Tokens}`,
                computeItemKey: (_, token) => `${token.id}-${token.contract_address}`,
                itemContent: (_, item) => {
                    return getTokenItemContent(item);
                },
                components: TokenBookmarkListComponents,
            }}
            NoResultsFallbackProps={{
                message: <Trans>You haven&#39;t bookmarked any tokens.</Trans>,
            }}
        />
    );
}
