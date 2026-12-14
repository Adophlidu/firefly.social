import { describe, expect, test } from 'vitest';

import { getStandaloneCardImageUrl } from '#/getStandaloneCardImageUrl.js';

const FOLDER = 'https://8nothtoc5ds7a0x3.public.blob.vercel-storage.com/graded-cards-renders/PSA142534995';

describe('getStandaloneCardImageUrl', () => {
    test('maps a framed render to its cut-out, keeping the frame', () => {
        expect(getStandaloneCardImageUrl(`${FOLDER}/nft_image_silver.jpg`)).toBe(
            `${FOLDER}/nft_image_standalone_silver.png`,
        );
        expect(getStandaloneCardImageUrl(`${FOLDER}/nft_image_golden.jpeg`)).toBe(
            `${FOLDER}/nft_image_standalone_golden.png`,
        );
        expect(getStandaloneCardImageUrl(`${FOLDER}/nft_image_diamond.webp`)).toBe(
            `${FOLDER}/nft_image_standalone_diamond.png`,
        );
    });

    test('maps the unsuffixed render and drops the query string', () => {
        expect(getStandaloneCardImageUrl(`${FOLDER}/nft_image.jpg?v=2`)).toBe(`${FOLDER}/nft_image_standalone.png`);
    });

    test('returns a cut-out URL unchanged', () => {
        const url = `${FOLDER}/nft_image_standalone_silver.png`;
        expect(getStandaloneCardImageUrl(url)).toBe(url);
        expect(getStandaloneCardImageUrl(`${FOLDER}/nft_image_standalone.png`)).toBe(
            `${FOLDER}/nft_image_standalone.png`,
        );
    });

    test('returns null for back images, other URLs and empty values', () => {
        expect(getStandaloneCardImageUrl(`${FOLDER}/nft_image_back.jpg`)).toBeNull();
        expect(getStandaloneCardImageUrl(`${FOLDER}/nft_image_back_silver.jpg`)).toBeNull();
        expect(getStandaloneCardImageUrl('https://example.com/front.png')).toBeNull();
        expect(getStandaloneCardImageUrl(`${FOLDER}/cover.jpg`)).toBeNull();
        expect(getStandaloneCardImageUrl(null)).toBeNull();
        expect(getStandaloneCardImageUrl(undefined)).toBeNull();
        expect(getStandaloneCardImageUrl('')).toBeNull();
    });
});
