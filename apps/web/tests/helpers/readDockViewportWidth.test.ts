/// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest';

import { readDockViewportWidth } from '#/helpers/readDockViewportWidth.js';

afterEach(() => {
    vi.restoreAllMocks();
});

describe('readDockViewportWidth', () => {
    test('uses the root element box, which excludes a stable scrollbar gutter', () => {
        // Chrome with classic scrollbars: clientWidth still counts the 15px gutter, the root box does not.
        Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 1864 });
        vi.spyOn(document.documentElement, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 1849, 0));

        expect(readDockViewportWidth()).toBe(1849);
    });

    test('rounds a fractional width down so the attached wallet never overflows', () => {
        vi.spyOn(document.documentElement, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 1440.6, 0));

        expect(readDockViewportWidth()).toBe(1440);
    });
});
