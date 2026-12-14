import { describe, expect, test } from 'vitest';

import { getLoupeBackground } from '#/helpers/cards/getLoupeBackground.js';

const IMAGE = { left: 100, top: 50, width: 400, height: 400 };

describe('getLoupeBackground', () => {
    test('scales the background by the zoom', () => {
        const { backgroundSize } = getLoupeBackground({
            pointer: { x: 300, y: 250 },
            image: IMAGE,
            zoom: 2.5,
            lensSize: 280,
        });
        expect(backgroundSize).toBe('1000px 1000px');
    });

    test('the centre of the image is at the centre of the lens', () => {
        // (200 * 2.5) - 140 = 360
        expect(
            getLoupeBackground({ pointer: { x: 300, y: 250 }, image: IMAGE, zoom: 2.5, lensSize: 280 })
                .backgroundPosition,
        ).toBe('-360px -360px');
    });

    test('the top-left corner is at the centre of the lens', () => {
        expect(
            getLoupeBackground({ pointer: { x: 100, y: 50 }, image: IMAGE, zoom: 2, lensSize: 200 }).backgroundPosition,
        ).toBe('100px 100px');
    });

    test('the bottom-right corner is at the centre of the lens', () => {
        // 400 * 2 - 100 = 700
        expect(
            getLoupeBackground({ pointer: { x: 500, y: 450 }, image: IMAGE, zoom: 2, lensSize: 200 })
                .backgroundPosition,
        ).toBe('-700px -700px');
    });

    test('a letterboxed picture is measured from its own edge', () => {
        const portrait = { left: 200, top: 50, width: 200, height: 400 };
        const result = getLoupeBackground({ pointer: { x: 250, y: 250 }, image: portrait, zoom: 2, lensSize: 100 });
        expect(result.backgroundSize).toBe('400px 800px');
        // x: 50 * 2 - 50 = 50; y: 200 * 2 - 50 = 350
        expect(result.backgroundPosition).toBe('-50px -350px');
    });
});
