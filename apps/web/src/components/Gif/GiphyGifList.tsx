import { MediaSource } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { Grid, SearchContext, SuggestionBar } from '@giphy/react-components';
import { memo, useContext } from 'react';

import type { IGif } from '#/types/giphy.js';

interface GiphyGifListProps {
    width: number;
    onSelected: (gif: IGif) => void;
}

export const GiphyGifList = memo<GiphyGifListProps>(function GiphyGifList({ width, onSelected }) {
    const { fetchGifs, searchKey } = useContext(SearchContext);
    const isMedium = useIsMedium();

    const [, fetchGiphyGifs] = useAsyncFn(
        async (offset: number) => {
            const result = await fetchGifs(offset);

            return {
                ...result,
                data: result.data.map((gif) => ({ ...gif, source: MediaSource.Giphy })),
            };
        },
        [fetchGifs],
    );

    return (
        <div className="relative h-full rounded">
            <div className="no-scrollbar h-full overflow-y-auto overflow-x-hidden px-3">
                <SuggestionBar />
                <Grid
                    className="ff-giphy-grid"
                    hideAttribution
                    noLink
                    key={searchKey}
                    columns={isMedium ? 3 : 2}
                    width={width}
                    fetchGifs={fetchGiphyGifs}
                    onGifClick={onSelected}
                />
            </div>
        </div>
    );
});
