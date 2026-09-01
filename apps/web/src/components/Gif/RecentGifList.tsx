import { memo } from 'react';

import { GifGridItem } from '#/components/Gif/GifGridItem.js';
import type { PickedGif } from '#/types/gif.js';

interface RecentGifListProps {
    gifs: PickedGif[];
    onSelected: (gif: PickedGif) => void;
}

/**
 * Recents are capped at 20, so a plain grid is enough — no virtualization or
 * pagination, unlike the network-backed list.
 */
export const RecentGifList = memo<RecentGifListProps>(function RecentGifList({ gifs, onSelected }) {
    return (
        <div className="no-scrollbar mt-2 grid grid-cols-3 gap-3.5 md:grid-cols-4 lg:grid-cols-3">
            {gifs.map((gif) => (
                <GifGridItem key={gif.id} gif={gif} onSelected={onSelected} />
            ))}
        </div>
    );
});
