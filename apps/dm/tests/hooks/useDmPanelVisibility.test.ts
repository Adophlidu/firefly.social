/// @vitest-environment jsdom
/// @vitest-environment-options { "url": "https://firefly.social/dm-iframe/?panel=1&to=0xpeer" }

import { act, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';

import { parseDmPanelVisibility, useDmPanelVisibility } from '#/hooks/useDmPanelVisibility.js';
import { renderHook } from '#tests/helpers/render.js';

function postFromHost(data: unknown, origin = window.location.origin) {
    act(() => {
        window.dispatchEvent(new MessageEvent('message', { data, origin }));
    });
}

function visibilityMessage(visible: boolean) {
    return { source: 'firefly-host', type: 'dm-panel-visibility', visible };
}

afterEach(cleanup);

describe('parseDmPanelVisibility', () => {
    test('reads the host envelope', () => {
        expect(parseDmPanelVisibility(visibilityMessage(false))).toBe(false);
        expect(parseDmPanelVisibility(visibilityMessage(true))).toBe(true);
    });

    test('ignores anything else on the wire', () => {
        expect(parseDmPanelVisibility(null)).toBeUndefined();
        expect(parseDmPanelVisibility('dm-panel-visibility')).toBeUndefined();
        expect(parseDmPanelVisibility({ source: 'firefly-chat', type: 'dm-panel-visibility', visible: false })).toBe(
            undefined,
        );
        expect(parseDmPanelVisibility({ source: 'firefly-host', type: 'session', visible: false })).toBeUndefined();
        expect(parseDmPanelVisibility({ source: 'firefly-host', type: 'dm-panel-visibility' })).toBeUndefined();
    });
});

describe('useDmPanelVisibility', () => {
    test('follows the host while running as its floating window', () => {
        const { result } = renderHook(() => useDmPanelVisibility(true));
        expect(result.current).toBe(true);

        postFromHost(visibilityMessage(false));
        expect(result.current).toBe(false);

        postFromHost(visibilityMessage(true));
        expect(result.current).toBe(true);
    });

    test('is always visible outside panel mode, where no host reports anything', () => {
        const { result } = renderHook(() => useDmPanelVisibility(false));

        postFromHost(visibilityMessage(false));

        expect(result.current).toBe(true);
    });

    test('ignores messages from another origin', () => {
        const { result } = renderHook(() => useDmPanelVisibility(true));

        postFromHost(visibilityMessage(false), 'https://evil.example');

        expect(result.current).toBe(true);
    });
});
