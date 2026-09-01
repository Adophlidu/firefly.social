import { memo } from 'react';

import { Image } from '#/components/Image.js';
import type { PickedGif } from '#/types/gif.js';

interface GifGridItemProps {
    gif: PickedGif;
    onSelected: (gif: PickedGif) => void;
}

export const GifGridItem = memo<GifGridItemProps>(function GifGridItem({ gif, onSelected }) {
    return (
        <div className="h-40 cursor-pointer" onClick={() => onSelected(gif)}>
            <Image
                width={160}
                height={160}
                className="size-full object-cover"
                src={gif.images.preview_gif.url}
                alt={gif.title}
            />
        </div>
    );
});
