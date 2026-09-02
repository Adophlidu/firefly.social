import { describe, expect, it } from 'vitest';

import {
    type GifItem,
    type GifPickerTab,
    isGifPickerTabSearchable,
    resolveGifPickerView,
    shouldShowGifPickerRecents,
    shouldShowGifPickerTabs,
} from '#/gifPickerTypes.js';

function createGif(id: string): GifItem<{ provider: string }> {
    return {
        id,
        title: `gif ${id}`,
        previewUrl: `https://example.com/${id}-preview.gif`,
        originalUrl: `https://example.com/${id}.gif`,
        width: 100,
        height: 100,
        raw: { provider: 'test' },
    };
}

const TABS: GifPickerTab[] = [
    { id: 'gifs', label: 'GIFs', searchable: true },
    { id: 'emoji', label: 'Emoji', searchable: false },
];

describe('resolveGifPickerView', () => {
    it('keeps the loaded pages on screen when a later page fails', () => {
        // A blip mid-scroll must not swap dozens of loaded GIFs for an error panel.
        expect(resolveGifPickerView({ errorText: 'boom', isFetching: false, itemCount: 3 })).toBe('list');
    });

    it('shows the error state when the failure leaves nothing to display', () => {
        expect(resolveGifPickerView({ errorText: 'boom', isFetching: false, itemCount: 0 })).toBe('error');
        expect(resolveGifPickerView({ errorText: 'boom', isFetching: true, itemCount: 0 })).toBe('error');
    });

    it('treats an empty list with a request in flight as the first load', () => {
        expect(resolveGifPickerView({ isFetching: true, itemCount: 0 })).toBe('loading');
    });

    it('only reports "no results" once the request settles', () => {
        expect(resolveGifPickerView({ isFetching: false, itemCount: 0 })).toBe('empty');
    });

    it('keeps the list visible while the next page loads', () => {
        expect(resolveGifPickerView({ isFetching: true, itemCount: 12 })).toBe('list');
        expect(resolveGifPickerView({ errorText: null, isFetching: false, itemCount: 12 })).toBe('list');
    });
});

describe('shouldShowGifPickerTabs', () => {
    it('hides the bar when there is nothing to switch between', () => {
        expect(shouldShowGifPickerTabs(undefined)).toBe(false);
        expect(shouldShowGifPickerTabs([])).toBe(false);
        expect(shouldShowGifPickerTabs([TABS[0]])).toBe(false);
    });

    it('shows the bar from two tabs up', () => {
        expect(shouldShowGifPickerTabs(TABS)).toBe(true);
    });
});

describe('isGifPickerTabSearchable', () => {
    it('follows the active tab', () => {
        expect(isGifPickerTabSearchable(TABS, 'gifs')).toBe(true);
        expect(isGifPickerTabSearchable(TABS, 'emoji')).toBe(false);
    });

    it('keeps the search box when there are no tabs or the active one is unknown', () => {
        expect(isGifPickerTabSearchable(undefined, undefined)).toBe(true);
        expect(isGifPickerTabSearchable(TABS, 'unknown')).toBe(true);
    });
});

describe('shouldShowGifPickerRecents', () => {
    it('requires at least one recent GIF', () => {
        expect(shouldShowGifPickerRecents({ recentGifs: undefined, query: '' })).toBe(false);
        expect(shouldShowGifPickerRecents({ recentGifs: [], query: '' })).toBe(false);
        expect(shouldShowGifPickerRecents({ recentGifs: [createGif('a')], query: '' })).toBe(true);
    });

    it('hides recents once the user searches, whitespace aside', () => {
        expect(shouldShowGifPickerRecents({ recentGifs: [createGif('a')], query: 'cat' })).toBe(false);
        expect(shouldShowGifPickerRecents({ recentGifs: [createGif('a')], query: '   ' })).toBe(true);
    });
});
