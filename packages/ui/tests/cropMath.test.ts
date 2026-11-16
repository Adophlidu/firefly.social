import { describe, expect, it } from 'vitest';

import { resolveCropOutputType } from '#/image-crop/cropImageFile.js';
import {
    clampCropState,
    DEFAULT_CROP_STATE,
    getCropRect,
    getCropSize,
    isIdentityCrop,
    resolveCropAspect,
} from '#/image-crop/cropMath.js';

describe('resolveCropAspect', () => {
    it('maps presets to frame aspects', () => {
        expect(resolveCropAspect('original', 400, 300)).toBeCloseTo(4 / 3);
        expect(resolveCropAspect('wide', 400, 300)).toBeCloseTo(16 / 9);
        expect(resolveCropAspect('square', 400, 300)).toBe(1);
    });
});

describe('getCropSize', () => {
    it('covers the full image for the original preset at zoom 1', () => {
        expect(getCropSize(DEFAULT_CROP_STATE, 400, 300)).toEqual({ width: 400, height: 300 });
    });

    it('fits the largest square inside a landscape image', () => {
        expect(getCropSize({ preset: 'square', zoom: 1 }, 400, 300)).toEqual({ width: 300, height: 300 });
    });

    it('fits a wide frame inside a portrait image by width', () => {
        const size = getCropSize({ preset: 'wide', zoom: 1 }, 900, 1600);
        expect(size.width).toBeCloseTo(900);
        expect(size.height).toBeCloseTo(506.25);
    });

    it('shrinks the crop by the zoom factor and clamps zoom to the allowed range', () => {
        expect(getCropSize({ preset: 'square', zoom: 2 }, 400, 300)).toEqual({ width: 150, height: 150 });
        expect(getCropSize({ preset: 'square', zoom: 10 }, 400, 300)).toEqual({ width: 100, height: 100 });
        expect(getCropSize({ preset: 'square', zoom: 0 }, 400, 300)).toEqual({ width: 300, height: 300 });
    });
});

describe('clampCropState', () => {
    it('keeps the crop inside the image', () => {
        const clamped = clampCropState({ preset: 'square', zoom: 1, centerX: 0, centerY: 1 }, 400, 300);
        expect(clamped.centerX).toBeCloseTo(150 / 400);
        expect(clamped.centerY).toBeCloseTo(0.5);
    });

    it('allows panning anywhere the zoomed crop still fits', () => {
        const clamped = clampCropState({ preset: 'original', zoom: 2, centerX: 0.3, centerY: 0.7 }, 400, 300);
        expect(clamped.centerX).toBeCloseTo(0.3);
        expect(clamped.centerY).toBeCloseTo(0.7);
    });
});

describe('getCropRect', () => {
    it('returns the source rect in image pixels', () => {
        expect(getCropRect({ preset: 'square', zoom: 1, centerX: 1, centerY: 0.5 }, 400, 300)).toEqual({
            x: 100,
            y: 0,
            width: 300,
            height: 300,
        });
    });

    it('centres a zoomed crop on the requested point', () => {
        expect(getCropRect({ preset: 'original', zoom: 2, centerX: 0.5, centerY: 0.5 }, 400, 300)).toEqual({
            x: 100,
            y: 75,
            width: 200,
            height: 150,
        });
    });
});

describe('isIdentityCrop', () => {
    it('is true only for the untouched original preset', () => {
        expect(isIdentityCrop(DEFAULT_CROP_STATE)).toBe(true);
        expect(isIdentityCrop({ ...DEFAULT_CROP_STATE, centerX: 0.2 })).toBe(true);
        expect(isIdentityCrop({ ...DEFAULT_CROP_STATE, zoom: 1.5 })).toBe(false);
        expect(isIdentityCrop({ ...DEFAULT_CROP_STATE, preset: 'square' })).toBe(false);
    });
});

describe('resolveCropOutputType', () => {
    it('keeps formats canvas can encode losslessly and falls back to JPEG', () => {
        expect(resolveCropOutputType('image/png')).toBe('image/png');
        expect(resolveCropOutputType('image/webp')).toBe('image/webp');
        expect(resolveCropOutputType('image/jpeg')).toBe('image/jpeg');
        expect(resolveCropOutputType('image/heic')).toBe('image/jpeg');
    });
});
