'use client';

import { GridListInPage, type InfiniteQueryResultLike } from '@dimensiondev/ui/GridListInPage';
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
    return (
        <div className="flex h-12 items-center justify-center rounded-lg bg-lightBg text-sm text-main">{item}</div>
    );
}

export const GridListInPageDemo = memo(function GridListInPageDemo() {
    // w-full: VirtuosoGrid's absolutely positioned scroller collapses to 0 width as a flex item.
    return (
        <div className="w-full min-w-0">
            <GridListInPage
                queryResult={queryResult}
                noResultsMessage="No results."
                VirtualGridListProps={{
                    useWindowScroll: false,
                    style: { height: 260 },
                    listClassName: 'grid grid-cols-4 gap-2 p-2',
                    itemContent: renderItem,
                }}
            />
        </div>
    );
});
