/// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import {
    GIF_CATEGORIES,
    GifCategory,
    GifCategoryLabel,
    resolveGifCategorySearchTerm,
} from '#/components/Gif/gifCategories.js';

afterEach(cleanup);

describe('GIF categories', () => {
    it('offers the Bluesky app categories, in order, with recents promoted out of the pill row', () => {
        expect(GIF_CATEGORIES.map((x) => x.id)).toEqual([
            GifCategory.Trending,
            GifCategory.Love,
            GifCategory.Happy,
            GifCategory.Sad,
            GifCategory.Party,
            GifCategory.Yes,
        ]);
    });

    it('reuses the official search terms so both apps surface the same results', () => {
        expect(resolveGifCategorySearchTerm(GifCategory.Love)).toBe('love');
        expect(resolveGifCategorySearchTerm(GifCategory.Happy)).toBe('happy');
        expect(resolveGifCategorySearchTerm(GifCategory.Sad)).toBe('cry');
        expect(resolveGifCategorySearchTerm(GifCategory.Party)).toBe('congratulations');
        expect(resolveGifCategorySearchTerm(GifCategory.Yes)).toBe('yes');
    });

    it('falls back to an empty term for the listing category, which hits /featured', () => {
        expect(resolveGifCategorySearchTerm(GifCategory.Trending)).toBe('');
    });

    it('gives every category its own icon, which is all that renders below the md breakpoint', () => {
        const icons = GIF_CATEGORIES.map((x) => x.icon);

        expect(icons.every(Boolean)).toBe(true);
        // A copy-pasted icon would leave two pills indistinguishable on mobile.
        expect(new Set(icons).size).toBe(icons.length);
    });

    it('labels every category, and keeps the labels distinct in the pill row', () => {
        const labels = GIF_CATEGORIES.map((category) => {
            const { container, unmount } = render(createElement(GifCategoryLabel, { id: category.id }));
            const text = container.textContent;
            unmount();
            return text;
        });

        expect(labels.every(Boolean)).toBe(true);
        expect(new Set(labels).size).toBe(labels.length);
    });

    it('renders the label as text so it can serve as the pill accessible name', () => {
        render(createElement(GifCategoryLabel, { id: GifCategory.Trending }));

        expect(screen.getByText('Trending')).toBeTruthy();
    });
});
