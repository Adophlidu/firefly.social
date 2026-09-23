'use client';

import { GifPicker } from '@dimensiondev/ui/GifPicker';
import type { GifItem } from '@dimensiondev/ui/gifPickerTypes';
import { useGifPickerQuery } from '@dimensiondev/ui/useGifPickerQuery';
import { memo, useCallback, useMemo, useState } from 'react';

import {
    GIF_CATEGORIES,
    GifCategory,
    GifCategoryLabel,
    resolveGifCategorySearchTerm,
} from '#/components/Gif/gifCategories.js';
import { toGifPickerItem } from '#/helpers/toGifPickerItem.js';
import { fetchKlipyGifs } from '#/services/fetchKlipyGifs.js';
import { useRecentGifsStore } from '#/store/useRecentGifsStore.js';
import type { PickedGif } from '#/types/gif.js';

interface KlipyGifPickerProps {
    open: boolean;
    onClose: () => void;
    /** Returns whether the GIF was actually attached — a rejected pick is not a recent. */
    onSelected: (gif: PickedGif) => boolean;
}

const KLIPY_QUERY_KEY = ['klipy-gif-list'];

async function fetchPage({ pageParam, keyword, signal }: { pageParam: string; keyword: string; signal: AbortSignal }) {
    const page = await fetchKlipyGifs({ cursor: pageParam, q: keyword || undefined, signal });

    return { data: page.data, next: page.cursor || null };
}

/** KLIPY is the provider for posts that go to Bluesky. */
export const KlipyGifPicker = memo(function KlipyGifPicker({ open, onClose, onSelected }: KlipyGifPickerProps) {
    const [activeCategory, setActiveCategory] = useState(GifCategory.Trending);
    const { recentGifs, addRecentGif } = useRecentGifsStore();

    const { query, onQueryChange, result, errorText, onRetry } = useGifPickerQuery({
        queryKey: KLIPY_QUERY_KEY,
        // A typed query wins over the active pill; clearing it falls back to the category.
        resolveKeyword: useCallback(
            (debouncedQuery: string) => debouncedQuery || resolveGifCategorySearchTerm(activeCategory),
            [activeCategory],
        ),
        initialPageParam: '',
        fetchPage,
        toItem: toGifPickerItem,
        enabled: open,
    });

    const categories = useMemo(
        () =>
            GIF_CATEGORIES.map(({ id, icon: Icon }) => ({
                id,
                label: <GifCategoryLabel id={id} />,
                icon: <Icon className="size-4" />,
            })),
        [],
    );

    const recents = useMemo(() => recentGifs.map(toGifPickerItem), [recentGifs]);

    const onSelect = useCallback(
        (item: GifItem<PickedGif>) => {
            // Recording first would let a GIF rejected for its size still lead the recents.
            if (onSelected(item.raw)) addRecentGif(item.raw);
        },
        [addRecentGif, onSelected],
    );

    const onCategoryChange = useCallback(
        (categoryId: string) => {
            const category = GIF_CATEGORIES.find((x) => x.id === categoryId);
            if (!category) return;
            // Drop the query too, otherwise the picked pill would have no visible effect.
            onQueryChange('');
            setActiveCategory(category.id);
        },
        [onQueryChange],
    );

    return (
        <GifPicker<PickedGif>
            open={open}
            query={query}
            result={result}
            categories={categories}
            // A running search wins over the pill, so none reads as selected meanwhile.
            activeCategoryId={query ? undefined : activeCategory}
            recentGifs={recents}
            errorText={errorText}
            onQueryChange={onQueryChange}
            onCategoryChange={onCategoryChange}
            onSelect={onSelect}
            onRetry={onRetry}
            onClose={onClose}
        />
    );
});
