'use client';

import { GifPicker } from '@dimensiondev/ui/GifPicker';
import type { GifItem } from '@dimensiondev/ui/gifPickerTypes';
import { memo, useCallback } from 'react';

import { useGifPickerQuery } from '#/hooks/useGifPickerQuery.js';
import { createDmGifDraft } from '#/providers/orb/chat/media.js';
import type { DmAttachmentDraft } from '#/providers/orb/chat/types.js';
import { type DmGif, fetchDmGifs } from '#/services/fetchDmGifs.js';

interface DmGifPickerProps {
    open: boolean;
    onClose: () => void;
    onSelect: (attachment: DmAttachmentDraft) => void;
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

export const DmGifPicker = memo(function DmGifPicker({ open, onClose, onSelect }: DmGifPickerProps) {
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
