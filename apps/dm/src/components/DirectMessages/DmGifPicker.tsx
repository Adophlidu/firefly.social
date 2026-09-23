import type { DmAttachmentDraft } from '@dimensiondev/orb-chat';
import { createDmGifDraft } from '@dimensiondev/orb-chat';
import { GifPicker, type GifPickerProps } from '@dimensiondev/ui/GifPicker';
import type { GifItem } from '@dimensiondev/ui/gifPickerTypes';
import { useGifPickerQuery } from '@dimensiondev/ui/useGifPickerQuery';
import { memo, useCallback } from 'react';

import { type DmGif, fetchDmGifs } from '#/services/fetchDmGifs.js';

interface DmGifPickerProps {
    open: boolean;
    onClose: () => void;
    onSelect: (attachment: DmAttachmentDraft) => void;
    /** The composer nodes that toggle this picker; clicks on them must not close it. */
    anchorTriggerRef?: GifPickerProps<DmGif>['anchorTriggerRef'];
}

const DM_QUERY_KEY = ['dm-gifs'];

function toGifItem(gif: DmGif): GifItem<DmGif> {
    return {
        id: gif.id,
        previewUrl: gif.preview,
        originalUrl: gif.url,
        width: gif.width,
        height: gif.height,
        raw: gif,
    };
}

async function fetchPage({ pageParam, keyword, signal }: { pageParam: number; keyword: string; signal: AbortSignal }) {
    const page = await fetchDmGifs(keyword, { offset: pageParam, signal });

    return { data: page.data, next: page.nextOffset };
}

export const DmGifPicker = memo(function DmGifPicker({ open, onClose, onSelect, anchorTriggerRef }: DmGifPickerProps) {
    const { query, onQueryChange, result, errorText, onRetry } = useGifPickerQuery({
        queryKey: DM_QUERY_KEY,
        initialPageParam: 0,
        fetchPage,
        toItem: toGifItem,
        enabled: open,
    });

    const handleSelect = useCallback(
        (item: GifItem<DmGif>) => {
            onSelect(createDmGifDraft(item.raw.url, item.raw.width, item.raw.height));
            onClose();
        },
        [onClose, onSelect],
    );

    return (
        <GifPicker<DmGif>
            // Anchored to the composer rather than centered: this app renders inside the
            // /dm-iframe, where a centered modal centers in the frame instead of the page.
            variant="anchored"
            anchorTriggerRef={anchorTriggerRef}
            open={open}
            query={query}
            result={result}
            errorText={errorText}
            onQueryChange={onQueryChange}
            onSelect={handleSelect}
            onRetry={onRetry}
            onClose={onClose}
        />
    );
});
