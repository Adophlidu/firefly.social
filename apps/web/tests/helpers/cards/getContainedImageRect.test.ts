import { describe, expect, test } from 'vitest';

import { getContainedImageRect } from '#/helpers/cards/getContainedImageRect.js';

const BOX = { left: 100, top: 50, width: 400, height: 400 };

describe('getContainedImageRect', () => {
    test('a square image fills a square box', () => {
        expect(getContainedImageRect({ box: BOX, naturalWidth: 2000, naturalHeight: 2000 })).toEqual(BOX);
    });

    test('a portrait image is letterboxed left and right', () => {
        expect(getContainedImageRect({ box: BOX, naturalWidth: 1000, naturalHeight: 2000 })).toEqual({
            left: 200,
            top: 50,
            width: 200,
            height: 400,
        });
    });

    test('a landscape image is letterboxed top and bottom', () => {
        expect(getContainedImageRect({ box: BOX, naturalWidth: 2000, naturalHeight: 1000 })).toEqual({
            left: 100,
            top: 150,
            width: 400,
            height: 200,
        });
    });

    test('a wide box centres a square image horizontally', () => {
        expect(
            getContainedImageRect({
                box: { left: 0, top: 0, width: 800, height: 400 },
                naturalWidth: 500,
                naturalHeight: 500,
            }),
        ).toEqual({ left: 200, top: 0, width: 400, height: 400 });
    });

    test('an unknown natural size gives the whole box', () => {
        expect(getContainedImageRect({ box: BOX, naturalWidth: 0, naturalHeight: 0 })).toEqual(BOX);
    });
});
