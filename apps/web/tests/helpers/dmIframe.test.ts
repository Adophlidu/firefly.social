import { describe, expect, test } from 'vitest';

import { createDmPanelVisibilityMessage, resolveDmIframeSrc, resolveDmPanelIframeSrc } from '#/helpers/dmIframe.js';

describe('resolveDmIframeSrc', () => {
    test('points at the slash-less rewrite path, so no 308 precedes the iframe load', () => {
        expect(resolveDmIframeSrc(new URLSearchParams(''))).toBe('/dm-iframe');
    });

    test('forwards every deep link the DM app reads', () => {
        expect(resolveDmIframeSrc(new URLSearchParams('channel=abc&to=0x01&tab=requests'))).toBe(
            '/dm-iframe?channel=abc&to=0x01&tab=requests',
        );
    });

    test('drops blank values and parameters that belong to the host', () => {
        expect(resolveDmIframeSrc(new URLSearchParams('channel=%20%20&to=0x01&source=lens'))).toBe(
            '/dm-iframe?to=0x01',
        );
    });

    test('escapes a value so it cannot rewrite the iframe path', () => {
        expect(resolveDmIframeSrc(new URLSearchParams('to=0x01%26panel%3D1'))).toBe('/dm-iframe?to=0x01%26panel%3D1');
    });
});

describe('resolveDmPanelIframeSrc', () => {
    test('asks the DM app for the compact layout, aimed at the target', () => {
        expect(resolveDmPanelIframeSrc('0xa11ce')).toBe('/dm-iframe?panel=1&to=0xa11ce');
    });

    test('escapes the target so it cannot smuggle in another parameter', () => {
        expect(resolveDmPanelIframeSrc('0xa11ce&panel=0')).toBe('/dm-iframe?panel=1&to=0xa11ce%26panel%3D0');
    });

    test('still opens the compact layout when no target is known', () => {
        expect(resolveDmPanelIframeSrc('  ')).toBe('/dm-iframe?panel=1');
    });
});

describe('createDmPanelVisibilityMessage', () => {
    // apps/dm parses exactly this envelope in hooks/useDmPanelVisibility.ts.
    test('names the host as the source so the app can tell it from other postMessage traffic', () => {
        expect(createDmPanelVisibilityMessage(false)).toEqual({
            source: 'firefly-host',
            type: 'dm-panel-visibility',
            visible: false,
        });
        expect(createDmPanelVisibilityMessage(true).visible).toBe(true);
    });
});
