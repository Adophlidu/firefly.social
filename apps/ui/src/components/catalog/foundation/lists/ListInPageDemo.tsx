'use client';

import { type InfiniteQueryResultLike, ListInPage } from '@dimensiondev/ui/ListInPage';
import { memo } from 'react';

const ITEMS = Array.from({ length: 24 }, (_, i) => `Item ${i + 1}`);

const queryResult: InfiniteQueryResultLike<string> = {
    data: ITEMS,
    hasNextPage: false,
    fetchNextPage: async () => {},
    isFetchingNextPage: false,
    isFetching: false,
};

function renderItem(_index: number, item: string) {
    return <div className="border-b border-secondaryLine px-4 py-2 text-sm text-main last:border-b-0">{item}</div>;
}

export const ListInPageDemo = memo(function ListInPageDemo() {
    // w-full: Virtuoso's absolutely positioned scroller collapses to 0 width as a flex item.
    return (
        <div className="w-full min-w-0">
            <ListInPage
                queryResult={queryResult}
                noResultsMessage="No results."
                VirtualListProps={{
                    useWindowScroll: false,
                    style: { height: 260 },
                    itemContent: renderItem,
                }}
            />
        </div>
    );
});
