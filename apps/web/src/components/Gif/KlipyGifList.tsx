import { EMPTY_LIST } from '@dimensiondev/constants';
import { classNames } from '@dimensiondev/utils/classNames';
import { createIndicator, createNextIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import type { GridItemProps, GridListProps } from 'react-virtuoso';

import { GifGridItem } from '#/components/Gif/GifGridItem.js';
import { GridListInPage } from '#/components/GridListInPage.js';
import { fetchKlipyGifs } from '#/services/fetchKlipyGifs.js';
import type { PickedGif } from '#/types/gif.js';

function getItemContent(gif: PickedGif, onSelected: (gif: PickedGif) => void) {
    return <GifGridItem gif={gif} onSelected={onSelected} />;
}

function GridList({ className, children, ...props }: GridListProps) {
    return (
        <div {...props} className={classNames('grid grid-cols-3 gap-3.5 md:grid-cols-4 lg:grid-cols-3', className)}>
            {children}
        </div>
    );
}

function GridItem({ children, ...props }: GridItemProps) {
    return <div {...props}>{children}</div>;
}

const KlipyGifListComponents = {
    List: GridList,
    Item: GridItem,
};

interface KlipyGifListProps {
    keyword: string;
    onSelected: (gif: PickedGif) => void;
}

export function KlipyGifList({ keyword, onSelected }: KlipyGifListProps) {
    const queryResult = useSuspenseInfiniteQuery({
        initialPageParam: '',
        queryKey: ['klipy-gif-list', keyword],
        queryFn: async ({ pageParam }) => {
            const result = await fetchKlipyGifs({ cursor: pageParam, q: keyword || undefined });

            return createPageable(
                result.data,
                createIndicator(),
                result.cursor ? createNextIndicator(undefined, result.cursor) : undefined,
            );
        },
        getNextPageParam: (lastPage) => lastPage?.nextIndicator?.id,
        select: (data) => data.pages.flatMap((page) => page.data ?? EMPTY_LIST),
    });

    return (
        <GridListInPage
            hiddenFooter
            queryResult={queryResult}
            className="no-scrollbar mt-2 h-full"
            VirtualGridListProps={{
                useWindowScroll: false,
                className: 'no-scrollbar',
                components: KlipyGifListComponents,
                itemContent: (_, item) => {
                    return getItemContent(item, onSelected);
                },
            }}
        />
    );
}
