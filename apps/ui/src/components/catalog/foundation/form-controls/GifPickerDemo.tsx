'use client';

import { GifPicker } from '@dimensiondev/ui/GifPicker';
import type { GifItem, GifPickerResult } from '@dimensiondev/ui/gifPickerTypes';
import { memo, useMemo, useState } from 'react';

// GIF CDNs sit behind no image allowlist, so the demo fakes the thumbnails with
// inline SVGs — the picker only ever renders them through a plain <img>.
function tile(bg: string, label: string) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="180"><rect width="100%" height="100%" fill="${bg}"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-size="22" font-family="sans-serif">${label}</text></svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

interface MockGif {
    id: string;
    title: string;
    bg: string;
    tab: 'gifs' | 'stickers';
    category: 'trending' | 'love' | 'happy';
}

const MOCK_GIFS: MockGif[] = [
    { id: 'g1', title: 'celebrate', bg: '#6366f1', tab: 'gifs', category: 'trending' },
    { id: 'g2', title: 'thumbs up', bg: '#0ea5e9', tab: 'gifs', category: 'happy' },
    { id: 'g3', title: 'heart eyes', bg: '#ec4899', tab: 'gifs', category: 'love' },
    { id: 'g4', title: 'mind blown', bg: '#f59e0b', tab: 'gifs', category: 'trending' },
    { id: 'g5', title: 'happy dance', bg: '#10b981', tab: 'gifs', category: 'happy' },
    { id: 'g6', title: 'blowing kiss', bg: '#ef4444', tab: 'gifs', category: 'love' },
    { id: 'g7', title: 'clapping', bg: '#8b5cf6', tab: 'gifs', category: 'trending' },
    { id: 'g8', title: 'facepalm', bg: '#64748b', tab: 'gifs', category: 'trending' },
    { id: 's1', title: 'sparkle sticker', bg: '#d946ef', tab: 'stickers', category: 'trending' },
    { id: 's2', title: 'love sticker', bg: '#f43f5e', tab: 'stickers', category: 'love' },
    { id: 's3', title: 'party sticker', bg: '#22c55e', tab: 'stickers', category: 'happy' },
];

function toGifItem(mock: MockGif): GifItem<MockGif> {
    return {
        id: mock.id,
        title: mock.title,
        previewUrl: tile(mock.bg, mock.title),
        originalUrl: tile(mock.bg, mock.title),
        width: 240,
        height: 180,
        raw: mock,
    };
}

const TABS = [
    { id: 'gifs', label: 'GIFs', searchable: true },
    { id: 'stickers', label: 'Stickers', searchable: true },
] as const;

const CATEGORIES = [
    { id: 'trending', label: 'Trending' },
    { id: 'love', label: 'Love' },
    { id: 'happy', label: 'Happy' },
] as const;

export const GifPickerDemo = memo(function GifPickerDemo() {
    const [open, setOpen] = useState(false);
    const [tab, setTab] = useState<'gifs' | 'stickers'>('gifs');
    const [category, setCategory] = useState('trending');
    const [query, setQuery] = useState('');
    const [picked, setPicked] = useState<GifItem<MockGif> | null>(null);

    const result = useMemo<GifPickerResult<MockGif>>(() => {
        const q = query.trim().toLowerCase();
        const data = MOCK_GIFS.filter(
            (gif) =>
                gif.tab === tab &&
                (q ? gif.title.toLowerCase().includes(q) : gif.category === category),
        ).map(toGifItem);
        return {
            data,
            hasNextPage: false,
            fetchNextPage: async () => {},
            isFetchingNextPage: false,
            isFetching: false,
        };
    }, [tab, category, query]);

    const recentGifs = useMemo(() => MOCK_GIFS.slice(0, 3).map(toGifItem), []);

    return (
        <div className="flex items-center gap-3">
            <button
                type="button"
                className="rounded-lg border border-line px-4 py-2 text-sm font-medium"
                onClick={() => setOpen(true)}
            >
                Open GIF picker
            </button>

            {picked ? (
                <span className="flex items-center gap-2 text-sm text-second">
                    picked
                    {/* eslint-disable-next-line @next/next/no-img-element -- plain <img>, no next/image shim in this app yet */}
                    <img src={picked.previewUrl} alt={picked.title} className="h-9 w-12 rounded object-cover" />
                    <code className="text-xs">{picked.title}</code>
                </span>
            ) : null}

            <GifPicker<MockGif>
                open={open}
                onClose={() => setOpen(false)}
                tabs={TABS}
                activeTabId={tab}
                onTabChange={(id) => setTab(id as 'gifs' | 'stickers')}
                categories={CATEGORIES}
                activeCategoryId={category}
                onCategoryChange={setCategory}
                query={query}
                onQueryChange={setQuery}
                result={result}
                recentGifs={recentGifs}
                footer={<p className="text-center text-xs text-second">Powered by mock data</p>}
                onSelect={(item) => {
                    setPicked(item);
                    setOpen(false);
                }}
            />
        </div>
    );
});
