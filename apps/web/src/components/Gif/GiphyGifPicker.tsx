'use client';

import { GifPicker } from '@dimensiondev/ui/GifPicker';
import type { GifItem, GifPickerTab } from '@dimensiondev/ui/gifPickerTypes';
import { useGifPickerQuery } from '@dimensiondev/ui/useGifPickerQuery';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback, useState } from 'react';

import { Image } from '#/esm/Image.js';
import { toGifPickerItem } from '#/helpers/toGifPickerItem.js';
import { fetchGiphyGifs, type GiphyContentType } from '#/services/fetchGiphyGifs.js';
import type { PickedGif } from '#/types/gif.js';

interface GiphyTab extends GifPickerTab {
    id: GiphyContentType;
}

/** GIPHY's emoji catalogue has no search endpoint, so that tab carries no search box. */
const GIPHY_TABS: GiphyTab[] = [
    { id: 'gifs', label: <Trans>GIFs</Trans>, searchable: true },
    { id: 'stickers', label: <Trans>Stickers</Trans>, searchable: true },
    { id: 'text', label: <Trans>Text</Trans>, searchable: true },
    { id: 'emoji', label: <Trans>Emoji</Trans>, searchable: false },
];

/** Attribution is required by GIPHY's terms wherever their results are shown. */
const GIPHY_FOOTER = (
    <div className="flex items-center justify-end pr-1 text-[13px] font-bold text-second">
        <Trans>Powered by</Trans>
        <Image className="ml-2" alt="GIPHY" src="/image/giphy.png" width={12} height={12} />
        <span className="text-black dark:text-white">GIPHY</span>
    </div>
);

interface GiphyGifPickerProps {
    open: boolean;
    onClose: () => void;
    onSelected: (gif: PickedGif) => boolean;
}

/** GIPHY is the provider for every composer target except Bluesky. */
export const GiphyGifPicker = memo(function GiphyGifPicker({ open, onClose, onSelected }: GiphyGifPickerProps) {
    const [activeTab, setActiveTab] = useState<GiphyContentType>('gifs');

    const { query, onQueryChange, result, errorText, onRetry } = useGifPickerQuery({
        queryKey: ['giphy-gif-list', activeTab],
        // The emoji catalogue ignores keywords, so it must not re-key the query either.
        resolveKeyword: useCallback(
            (debouncedQuery: string) => (activeTab === 'emoji' ? '' : debouncedQuery),
            [activeTab],
        ),
        initialPageParam: 0,
        fetchPage: useCallback(
            async ({ pageParam, keyword, signal }: { pageParam: number; keyword: string; signal: AbortSignal }) => {
                const page = await fetchGiphyGifs({
                    type: activeTab,
                    q: keyword || undefined,
                    offset: pageParam,
                    signal,
                });
                return { data: page.data, next: page.nextOffset };
            },
            [activeTab],
        ),
        toItem: toGifPickerItem,
        enabled: open,
    });

    const onSelect = useCallback((item: GifItem<PickedGif>) => void onSelected(item.raw), [onSelected]);

    const onTabChange = useCallback((tabId: string) => {
        const tab = GIPHY_TABS.find((x) => x.id === tabId);
        if (!tab) return;
        setActiveTab(tab.id);
    }, []);

    return (
        <GifPicker<PickedGif>
            open={open}
            query={query}
            result={result}
            tabs={GIPHY_TABS}
            activeTabId={activeTab}
            errorText={errorText}
            footer={GIPHY_FOOTER}
            onQueryChange={onQueryChange}
            onTabChange={onTabChange}
            onSelect={onSelect}
            onRetry={onRetry}
            onClose={onClose}
        />
    );
});
