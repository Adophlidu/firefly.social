/// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';

import { GifCategory, getGifCategories, resolveGifCategorySearchTerm } from '#/components/Gif/GifCategoryPills.js';

describe('GIF categories', () => {
    it('offers the same seven categories as the official Bluesky app, in order', () => {
        expect(getGifCategories().map((x) => x.id)).toEqual([
            GifCategory.Recents,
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

    it('falls back to an empty term for the listing categories, which hit /featured', () => {
        expect(resolveGifCategorySearchTerm(GifCategory.Trending)).toBe('');
        expect(resolveGifCategorySearchTerm(GifCategory.Recents)).toBe('');
    });

    it('gives every category its own icon, which is all that renders below the md breakpoint', () => {
        const icons = getGifCategories().map((x) => x.icon);

        expect(icons.every(Boolean)).toBe(true);
        // A copy-pasted icon would leave two pills indistinguishable on mobile.
        expect(new Set(icons).size).toBe(icons.length);
    });

    it('labels every category, and keeps the labels distinct in the pill row', () => {
        const labels = getGifCategories().map((x) => x.label);

        expect(labels.every(Boolean)).toBe(true);
        expect(new Set(labels).size).toBe(labels.length);
    });
});
